import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { ServerConfig } from '../config.ts';
import { hashIdentifier, hashSessionToken } from '../db.ts';
import type { SecurityEventType, SecurityMonitor } from '../monitor.ts';

export interface RequestContext {
  requestId: string;
  ipHash: string;
}

export interface AuthenticatedAdmin {
  adminId: string;
  email: string;
  role: 'admin';
  sessionHash: string;
  csrfToken: string;
}

declare global {
  namespace Express {
    interface Request {
      ctx?: RequestContext;
      admin?: AuthenticatedAdmin;
    }
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.get('x-forwarded-proto');
  if (proto) {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.secure;
}

export function getExpectedHostOrigin(req: Request): string | null {
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return null;
  const protocol = isHttpsRequest(req) ? 'https' : req.protocol || 'http';
  return `${protocol}://${host}`;
}

export function attachRequestContext(config: ServerConfig, monitor: SecurityMonitor) {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestId = crypto.randomUUID();
    const rawIp = getClientIp(req);
    const ipHash = hashIdentifier(rawIp, config.sessionSecret);
    req.ctx = { requestId, ipHash };
    res.setHeader('X-Request-Id', requestId);
    monitor.trackTraffic(ipHash, requestId, req.path);
    next();
  };
}

export function createRateLimiter(options: {
  max: number;
  windowMs: number;
  keyPrefix: string;
  eventType?: SecurityEventType;
  monitor: SecurityMonitor;
  message?: string;
}) {
  const buckets = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const ipHash = req.ctx?.ipHash || 'unknown';
    const requestId = req.ctx?.requestId || 'unknown';
    const key = `${options.keyPrefix}:${ipHash}`;

    const timestamps = (buckets.get(key) || []).filter((ts) => now - ts < options.windowMs);
    if (timestamps.length >= options.max) {
      const oldest = timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Remaining', '0');

      options.monitor.record({
        requestId,
        eventType: options.eventType || 'RATE_LIMIT_EXCEEDED',
        severity: 'medium',
        endpoint: req.originalUrl || req.path,
        statusCode: 429,
        ipHash,
        detail: `Rate limit reached for ${options.keyPrefix}`,
      });

      res.status(429).json({
        error: options.message || 'Too many requests. Please wait before trying again.',
      });
      return;
    }

    timestamps.push(now);
    buckets.set(key, timestamps);
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - timestamps.length)));

    if (buckets.size > 2000) {
      for (const [k, list] of buckets.entries()) {
        if (list.length === 0 || now - list[list.length - 1] > options.windowMs) {
          buckets.delete(k);
        }
      }
    }

    next();
  };
}

export function requireJsonContentType(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    const contentType = req.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      res.status(415).json({ error: 'Content-Type must be application/json.' });
      return;
    }
  }
  next();
}

export function createCorsMiddleware(config: ServerConfig, monitor: SecurityMonitor) {
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.get('origin');
    if (!origin) {
      next();
      return;
    }

    const hostOrigin = getExpectedHostOrigin(req);
    const isSameHost = hostOrigin !== null && origin === hostOrigin;
    const isConfiguredOrigin = config.allowedOrigins.has(origin);

    if (!isSameHost && !isConfiguredOrigin) {
      monitor.record({
        requestId: req.ctx?.requestId || 'unknown',
        eventType: 'CORS_REJECTED',
        severity: 'medium',
        endpoint: req.originalUrl || req.path,
        statusCode: 403,
        ipHash: req.ctx?.ipHash || 'unknown',
        detail: `Blocked untrusted cross-origin request from ${origin}`,
      });
      res.status(403).json({ error: 'Origin not permitted.' });
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
    res.setHeader('Vary', 'Origin');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name) {
      try {
        result[name] = decodeURIComponent(val);
      } catch {
        result[name] = val;
      }
    }
  }
  return result;
}

export const SESSION_COOKIE_NAME = 'rymae_admin_session';

export function resolveAdminSession(
  req: Request,
  db: DatabaseSync,
  config: ServerConfig,
): AuthenticatedAdmin | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 32) {
    return null;
  }

  const sessionHash = hashSessionToken(rawToken, config.sessionSecret);
  const row = db
    .prepare(
      `SELECT s.id_hash, s.admin_id, s.csrf_token, s.expires_at, s.revoked, u.email, u.role
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.admin_id
       WHERE s.id_hash = ?`,
    )
    .get(sessionHash) as
    | {
        id_hash: string;
        admin_id: string;
        csrf_token: string;
        expires_at: string;
        revoked: number;
        email: string;
        role: string;
      }
    | undefined;

  if (!row || row.revoked !== 0 || row.role !== 'admin') {
    return null;
  }

  if (Date.parse(row.expires_at) <= Date.now()) {
    return null;
  }

  return {
    adminId: row.admin_id,
    email: row.email,
    role: 'admin',
    sessionHash: row.id_hash,
    csrfToken: row.csrf_token,
  };
}

export function createRequireAdmin(db: DatabaseSync, config: ServerConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    const admin = resolveAdminSession(req, db, config);
    if (!admin) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    req.admin = admin;
    next();
  };
}

export function createCsrfProtection(config: ServerConfig, monitor: SecurityMonitor) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }

    const origin = req.get('origin');
    const expectedHost = getExpectedHostOrigin(req);
    if (origin) {
      const originAllowed =
        (expectedHost !== null && origin === expectedHost) || config.allowedOrigins.has(origin);
      if (!originAllowed) {
        monitor.record({
          requestId: req.ctx?.requestId || 'unknown',
          eventType: 'CSRF_REJECTED',
          severity: 'high',
          endpoint: req.originalUrl || req.path,
          statusCode: 403,
          ipHash: req.ctx?.ipHash || 'unknown',
          detail: 'Origin mismatch on authenticated state-changing request',
        });
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }

    const headerToken = req.get('x-csrf-token') || '';
    const sessionToken = req.admin?.csrfToken || '';
    const a = Buffer.from(headerToken, 'utf8');
    const b = Buffer.from(sessionToken, 'utf8');

    if (!sessionToken || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      monitor.record({
        requestId: req.ctx?.requestId || 'unknown',
        eventType: 'CSRF_REJECTED',
        severity: 'high',
        endpoint: req.originalUrl || req.path,
        statusCode: 403,
        ipHash: req.ctx?.ipHash || 'unknown',
        detail: 'Missing or invalid CSRF token on state-changing admin route',
      });
      res.status(403).json({ error: 'Invalid or missing CSRF token.' });
      return;
    }

    next();
  };
}
