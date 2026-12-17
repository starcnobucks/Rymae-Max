import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import * as OTPAuth from 'otpauth';
import { z } from 'zod';
import { StrongPasswordSchema, type ServerConfig } from '../config.ts';
import { hashSessionToken, type AdminUserRecord } from '../db.ts';
import type { SecurityMonitor } from '../monitor.ts';
import {
  createCsrfProtection,
  createRateLimiter,
  createRequireAdmin,
  isHttpsRequest,
  requireJsonContentType,
  resolveAdminSession,
  SESSION_COOKIE_NAME,
} from '../middleware/security.ts';

const BCRYPT_ROUNDS = 12;
const SESSION_TTL_MS = 8 * 60 * 60_000;
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60_000;

const SetupCompleteSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    password: StrongPasswordSchema,
    totpCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app.'),
  })
  .strict();

const LoginSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    password: z.string().min(1).max(128),
    totpCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter your 6-digit MFA code.'),
  })
  .strict();

const EnquiryStatusSchema = z
  .object({
    status: z.enum(['new', 'reviewed', 'archived']),
  })
  .strict();

function verifyTotp(secretBase32: string, code: string): boolean {
  try {
    const totp = new OTPAuth.TOTP({
      issuer: 'RYMAE',
      label: 'Admin',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secretBase32),
    });
    const delta = totp.validate({ token: code, window: 1 });
    return delta !== null;
  } catch {
    return false;
  }
}

function setSessionCookie(res: Response, rawToken: string, isHttps: boolean): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response, isHttps: boolean): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function writeAuditLog(
  db: DatabaseSync,
  actorId: string,
  action: string,
  targetId: string | null,
  ipHash: string,
  detail: string,
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, target_id, ip_hash, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    crypto.randomUUID(),
    actorId,
    action,
    targetId,
    ipHash,
    detail.slice(0, 200),
    new Date().toISOString(),
  );
}

export async function seedConfiguredAdminIfPresent(
  db: DatabaseSync,
  config: ServerConfig,
): Promise<{ seeded: boolean; reason?: string }> {
  const provisioning = config.adminProvisioning;
  if (provisioning.mode === 'none') {
    return { seeded: false, reason: 'not_configured' };
  }

  if (provisioning.mode === 'invalid') {
    console.warn(
      `[RYMAE] Skipping environment admin provisioning (${provisioning.error || 'invalid configuration'}). Interactive first-run claim remains active if no administrator exists.`,
    );
    return { seeded: false, reason: 'invalid_config' };
  }

  const existingCheck = db
    .prepare('SELECT COUNT(*) as total FROM admin_users')
    .get() as { total: number };
  if (existingCheck.total > 0) {
    return { seeded: false, reason: 'already_exists' };
  }

  const passwordHash = await bcrypt.hash(provisioning.initialPassword, BCRYPT_ROUNDS);
  const adminId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const countRow = db
      .prepare('SELECT COUNT(*) as total FROM admin_users')
      .get() as { total: number };
    if (countRow.total > 0) {
      db.exec('ROLLBACK');
      return { seeded: false, reason: 'already_exists' };
    }

    db.prepare(
      `INSERT INTO admin_users (id, email, role, password_hash, mfa_secret, mfa_enabled, failed_attempts, locked_until, created_at)
       VALUES (?, ?, 'admin', ?, ?, 1, 0, NULL, ?)`,
    ).run(adminId, provisioning.email, passwordHash, provisioning.mfaSecret, createdAt);

    writeAuditLog(
      db,
      adminId,
      'ADMIN_ACCOUNT_PROVISIONED',
      adminId,
      'system',
      'Initial administrator provisioned from environment configuration',
    );
    db.exec('COMMIT');
    return { seeded: true };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function createAdminRouter(
  db: DatabaseSync,
  config: ServerConfig,
  monitor: SecurityMonitor,
): Router {
  const router = Router();
  const requireAdmin = createRequireAdmin(db, config);
  const csrfProtect = createCsrfProtection(config, monitor);

  // Pending setup secret held only in server memory until claimed (expires in 15 min)
  let pendingSetup: { secretBase32: string; expiresAt: number } | null = null;

  const authLimiter = createRateLimiter({
    max: 10,
    windowMs: 15 * 60_000,
    keyPrefix: 'admin-auth',
    eventType: 'AUTH_FAILURE',
    monitor,
    message: 'Too many authentication attempts. Please wait before trying again.',
  });

  function hasAdminAccount(): boolean {
    const row = db.prepare('SELECT COUNT(*) as total FROM admin_users').get() as { total: number };
    return row.total > 0;
  }

  function issueSession(adminId: string, res: Response, isHttps: boolean): string {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const idHash = hashSessionToken(rawToken, config.sessionSecret);
    const csrfToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

    db.prepare(
      `INSERT INTO admin_sessions (id_hash, admin_id, csrf_token, expires_at, revoked, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
    ).run(idHash, adminId, csrfToken, expiresAt, new Date().toISOString());

    setSessionCookie(res, rawToken, isHttps);
    return csrfToken;
  }

  router.get('/status', (req, res) => {
    const session = resolveAdminSession(req, db, config);
    const setupRequired = !hasAdminAccount();
    res.json({
      setupRequired,
      authenticated: Boolean(session),
      adminEmail: session?.email || null,
      csrfToken: session?.csrfToken || null,
    });
  });

  router.post('/setup/init', requireJsonContentType, authLimiter, (req, res) => {
    if (hasAdminAccount()) {
      res.status(403).json({ error: 'Administrator setup is already locked.' });
      return;
    }

    const secret = new OTPAuth.Secret({ size: 20 });
    const secretBase32 = secret.base32;
    pendingSetup = {
      secretBase32,
      expiresAt: Date.now() + 15 * 60_000,
    };

    const totp = new OTPAuth.TOTP({
      issuer: 'RYMAE',
      label: 'Admin',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret,
    });

    res.json({
      mfaSecret: secretBase32,
      otpauthUri: totp.toString(),
    });
  });

  router.post('/setup/complete', requireJsonContentType, authLimiter, async (req, res) => {
    const requestId = req.ctx?.requestId || 'unknown';
    const ipHash = req.ctx?.ipHash || 'unknown';

    if (hasAdminAccount()) {
      res.status(403).json({ error: 'Administrator setup is already locked.' });
      return;
    }

    if (!pendingSetup || pendingSetup.expiresAt <= Date.now()) {
      res.status(400).json({ error: 'Setup session expired. Generate a new MFA key and retry.' });
      return;
    }

    const parsed = SetupCompleteSchema.safeParse(req.body);
    if (!parsed.success) {
      monitor.record({
        requestId,
        eventType: 'VALIDATION_FAILURE',
        severity: 'low',
        endpoint: '/api/admin/setup/complete',
        statusCode: 400,
        ipHash,
        detail: 'Admin setup validation failed',
      });
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid setup fields.',
      });
      return;
    }

    const { email, password, totpCode } = parsed.data;
    if (!verifyTotp(pendingSetup.secretBase32, totpCode)) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const adminId = crypto.randomUUID();
    const secretToPersist = pendingSetup.secretBase32;

    db.exec('BEGIN IMMEDIATE');
    try {
      if (hasAdminAccount()) {
        db.exec('ROLLBACK');
        res.status(403).json({ error: 'Administrator setup is already locked.' });
        return;
      }

      pendingSetup = null;
      db.prepare(
        `INSERT INTO admin_users (id, email, role, password_hash, mfa_secret, mfa_enabled, failed_attempts, locked_until, created_at)
         VALUES (?, ?, 'admin', ?, ?, 1, 0, NULL, ?)`,
      ).run(adminId, email, passwordHash, secretToPersist, new Date().toISOString());

      writeAuditLog(db, adminId, 'ADMIN_ACCOUNT_CLAIMED', adminId, ipHash, 'Initial admin claimed');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const csrfToken = issueSession(adminId, res, isHttpsRequest(req));

    res.status(201).json({
      authenticated: true,
      adminEmail: email,
      csrfToken,
    });
  });

  router.post('/login', requireJsonContentType, authLimiter, async (req, res) => {
    const requestId = req.ctx?.requestId || 'unknown';
    const ipHash = req.ctx?.ipHash || 'unknown';

    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      monitor.record({
        requestId,
        eventType: 'AUTH_FAILURE',
        severity: 'low',
        endpoint: '/api/admin/login',
        statusCode: 400,
        ipHash,
        detail: 'Malformed login payload',
      });
      res.status(400).json({ error: 'Valid email, password, and 6-digit MFA code are required.' });
      return;
    }

    const { email, password, totpCode } = parsed.data;
    const admin = db
      .prepare('SELECT * FROM admin_users WHERE email = ?')
      .get(email) as AdminUserRecord | undefined;

    if (!admin) {
      monitor.record({
        requestId,
        eventType: 'AUTH_FAILURE',
        severity: 'medium',
        endpoint: '/api/admin/login',
        statusCode: 401,
        ipHash,
        detail: 'Admin login failed for unknown account',
      });
      res.status(401).json({ error: 'Invalid credentials or MFA code.' });
      return;
    }

    if (admin.locked_until && Date.parse(admin.locked_until) > Date.now()) {
      monitor.record({
        requestId,
        eventType: 'AUTH_LOCKOUT',
        severity: 'high',
        endpoint: '/api/admin/login',
        statusCode: 423,
        ipHash,
        detail: 'Login attempted while admin account is temporarily locked',
      });
      res.status(423).json({
        error: 'Account temporarily locked after repeated failed attempts. Try again later.',
      });
      return;
    }

    const passwordOk = await bcrypt.compare(password, admin.password_hash);
    const mfaOk = verifyTotp(admin.mfa_secret, totpCode);

    if (!passwordOk || !mfaOk) {
      const nextAttempts = admin.failed_attempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGINS;
      const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;

      db.prepare(
        'UPDATE admin_users SET failed_attempts = ?, locked_until = ? WHERE id = ?',
      ).run(shouldLock ? 0 : nextAttempts, lockedUntil, admin.id);

      monitor.record({
        requestId,
        eventType: shouldLock ? 'AUTH_LOCKOUT' : 'AUTH_FAILURE',
        severity: shouldLock ? 'high' : 'medium',
        endpoint: '/api/admin/login',
        statusCode: shouldLock ? 423 : 401,
        ipHash,
        detail: shouldLock
          ? 'Admin account locked after repeated invalid login attempts'
          : 'Invalid admin password or MFA code',
      });

      res.status(shouldLock ? 423 : 401).json({
        error: shouldLock
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : 'Invalid credentials or MFA code.',
      });
      return;
    }

    db.prepare(
      'UPDATE admin_users SET failed_attempts = 0, locked_until = NULL WHERE id = ?',
    ).run(admin.id);

    const csrfToken = issueSession(admin.id, res, isHttpsRequest(req));
    writeAuditLog(db, admin.id, 'ADMIN_LOGIN', admin.id, ipHash, 'Authenticated with password + MFA');

    res.json({
      authenticated: true,
      adminEmail: admin.email,
      csrfToken,
    });
  });

  router.post('/logout', requireAdmin, csrfProtect, (req, res) => {
    const admin = req.admin!;
    const ipHash = req.ctx?.ipHash || 'unknown';
    db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE id_hash = ?').run(admin.sessionHash);
    clearSessionCookie(res, isHttpsRequest(req));
    writeAuditLog(db, admin.adminId, 'ADMIN_LOGOUT', admin.adminId, ipHash, 'Session ended');
    res.json({ authenticated: false });
  });

  router.post('/sessions/revoke-all', requireAdmin, csrfProtect, (req, res) => {
    const admin = req.admin!;
    const ipHash = req.ctx?.ipHash || 'unknown';
    db.prepare('UPDATE admin_sessions SET revoked = 1 WHERE admin_id = ?').run(admin.adminId);
    clearSessionCookie(res, isHttpsRequest(req));
    writeAuditLog(
      db,
      admin.adminId,
      'SESSIONS_REVOKED_ALL',
      admin.adminId,
      ipHash,
      'All admin sessions revoked',
    );
    res.json({ authenticated: false, revokedAll: true });
  });

  router.get('/enquiries', requireAdmin, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, name, email, service, message, status, created_at
         FROM enquiries
         ORDER BY created_at DESC
         LIMIT 100`,
      )
      .all();
    res.json({ enquiries: rows });
  });

  router.patch(
    '/enquiries/:id',
    requireAdmin,
    requireJsonContentType,
    csrfProtect,
    (req, res) => {
      const admin = req.admin!;
      const ipHash = req.ctx?.ipHash || 'unknown';
      const id = String(req.params.id || '').trim();
      if (!/^RYM-[A-Z0-9]{8}$/.test(id)) {
        res.status(400).json({ error: 'Invalid enquiry identifier.' });
        return;
      }

      const parsed = EnquiryStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid status value.' });
        return;
      }

      const result = db
        .prepare('UPDATE enquiries SET status = ? WHERE id = ?')
        .run(parsed.data.status, id);

      if (result.changes === 0) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }

      writeAuditLog(
        db,
        admin.adminId,
        'ENQUIRY_STATUS_UPDATED',
        id,
        ipHash,
        `Updated status to ${parsed.data.status}`,
      );

      res.json({ id, status: parsed.data.status });
    },
  );

  router.get('/security-events', requireAdmin, (_req, res) => {
    const events = db
      .prepare(
        `SELECT id, timestamp, request_id, event_type, severity, endpoint, status_code, alert_triggered, detail
         FROM security_events
         ORDER BY timestamp DESC
         LIMIT 50`,
      )
      .all();

    const summary = db
      .prepare(
        `SELECT
           COUNT(*) as totalEvents,
           SUM(CASE WHEN alert_triggered = 1 THEN 1 ELSE 0 END) as alertsCount
         FROM security_events`,
      )
      .get() as { totalEvents: number; alertsCount: number | null };

    res.json({
      summary: {
        totalEvents: summary.totalEvents,
        alertsCount: summary.alertsCount || 0,
      },
      events,
    });
  });

  router.get('/audit-logs', requireAdmin, (_req, res) => {
    const logs = db
      .prepare(
        `SELECT id, actor_id, action, target_id, detail, created_at
         FROM audit_logs
         ORDER BY created_at DESC
         LIMIT 50`,
      )
      .all();
    res.json({ logs });
  });

  return router;
}
