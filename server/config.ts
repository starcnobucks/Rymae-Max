import crypto from 'node:crypto';
import dotenv from 'dotenv';
import * as OTPAuth from 'otpauth';
import { z } from 'zod';

dotenv.config();

const DEV_FALLBACK_SESSION_SECRET = crypto.randomBytes(32);
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;

const EmailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const StrongPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long.')
  .max(128, 'Password must be 128 characters or fewer.')
  .refine((v) => /[A-Z]/.test(v), 'Password must include an uppercase letter.')
  .refine((v) => /[a-z]/.test(v), 'Password must include a lowercase letter.')
  .refine((v) => /[0-9]/.test(v), 'Password must include a number.')
  .refine((v) => /[^A-Za-z0-9]/.test(v), 'Password must include a symbol.');

export interface AdminProvisioningConfig {
  mode: 'none' | 'configured' | 'invalid';
  email: string;
  initialPassword: string;
  mfaSecret: string;
  error?: string;
}

export interface ServerConfig {
  port: number;
  isProduction: boolean;
  dbPath: string;
  sessionSecret: Buffer;
  appUrl: string;
  allowedOrigins: Set<string>;
  frameAncestors: string;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
  geminiApiKey: string;
  adminProvisioning: AdminProvisioningConfig;
}

function parseOriginStrict(raw: string, varName: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_APP_URL') return null;

  if (trimmed === '*' || CONTROL_CHARS_RE.test(trimmed)) {
    throw new Error(`Invalid ${varName}: wildcard or control characters are not permitted.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${varName}: "${trimmed}" is not a valid URL origin.`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid ${varName}: only http:// and https:// origins are permitted.`);
  }

  if ((parsed.pathname && parsed.pathname !== '/') || parsed.search || parsed.hash) {
    throw new Error(`Invalid ${varName}: origin entries must not include paths, queries, or fragments.`);
  }

  return parsed.origin;
}

export function validateFrameAncestors(raw: string | undefined, isProduction: boolean): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return "'self' https://aistudio.google.com";
  }

  if (
    CONTROL_CHARS_RE.test(trimmed) ||
    trimmed.includes(';') ||
    trimmed.includes(',') ||
    trimmed.includes('<') ||
    trimmed.includes('>') ||
    trimmed.includes('\\')
  ) {
    throw new Error(
      'Invalid FRAME_ANCESTORS: semicolons, commas, backslashes, angle brackets, and control characters are forbidden.',
    );
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return "'self' https://aistudio.google.com";
  }

  if (tokens.includes("'none'")) {
    if (tokens.length > 1) {
      throw new Error("Invalid FRAME_ANCESTORS: 'none' cannot be combined with other source expressions.");
    }
    return "'none'";
  }

  const httpsHostPattern = /^https:\/\/(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*(:[0-9]{1,5})?$/i;
  const localDevHttpPattern = /^http:\/\/(localhost|127\.0\.0\.1)(:[0-9]{1,5})?$/i;

  for (const token of tokens) {
    if (token === "'self'" || token === 'https:') {
      continue;
    }

    const httpsMatch = httpsHostPattern.exec(token);
    if (httpsMatch) {
      const portStr = httpsMatch[3];
      if (portStr) {
        const portNum = Number(portStr.slice(1));
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          throw new Error(`Invalid FRAME_ANCESTORS: invalid port in source "${token}".`);
        }
      }
      continue;
    }

    if (!isProduction) {
      const localMatch = localDevHttpPattern.exec(token);
      if (localMatch) {
        const portStr = localMatch[2];
        if (portStr) {
          const portNum = Number(portStr.slice(1));
          if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
            throw new Error(`Invalid FRAME_ANCESTORS: invalid port in source "${token}".`);
          }
        }
        continue;
      }
    }

    throw new Error(
      `Invalid FRAME_ANCESTORS: "${token}" is not a permitted CSP frame-ancestors source expression.`,
    );
  }

  return tokens.join(' ');
}

export function validateSessionSecret(raw: string | undefined, isProduction: boolean): Buffer {
  const trimmed = (raw || '').trim();
  const isPlaceholder =
    trimmed === 'MY_SESSION_SECRET' || trimmed === 'CHANGE_ME' || trimmed === 'REPLACE_ME';

  if (!trimmed || isPlaceholder) {
    if (isProduction) {
      throw new Error(
        'Invalid SESSION_SECRET: a persistent high-entropy SESSION_SECRET (minimum 32 characters) is required in production.',
      );
    }
    return DEV_FALLBACK_SESSION_SECRET;
  }

  if (CONTROL_CHARS_RE.test(trimmed)) {
    throw new Error('Invalid SESSION_SECRET: control characters are not permitted.');
  }

  if (trimmed.length < 32 || new Set(trimmed).size < 10) {
    throw new Error(
      'Invalid SESSION_SECRET: secret must be at least 32 characters long with sufficient entropy (at least 10 distinct characters).',
    );
  }

  return crypto.createHash('sha256').update(trimmed).digest();
}

export function validateTurnstileConfig(
  rawSiteKey: string | undefined,
  rawSecretKey: string | undefined,
): { siteKey: string; secretKey: string } {
  const siteKey = (rawSiteKey || '').trim();
  const secretKey = (rawSecretKey || '').trim();

  if ((siteKey && !secretKey) || (!siteKey && secretKey)) {
    throw new Error(
      'Invalid Turnstile configuration: TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY must be configured together.',
    );
  }

  if (!siteKey && !secretKey) {
    return { siteKey: '', secretKey: '' };
  }

  if (/\s/.test(siteKey) || CONTROL_CHARS_RE.test(siteKey) || siteKey.startsWith('MY_TURNSTILE')) {
    throw new Error('Invalid Turnstile configuration: TURNSTILE_SITE_KEY format is invalid.');
  }

  if (
    /\s/.test(secretKey) ||
    CONTROL_CHARS_RE.test(secretKey) ||
    secretKey.startsWith('MY_TURNSTILE')
  ) {
    throw new Error('Invalid Turnstile configuration: TURNSTILE_SECRET_KEY format is invalid.');
  }

  return { siteKey, secretKey };
}

export function validateBase32MfaSecret(raw: string): string | null {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z2-7]{16,128}={0,6}$/.test(normalized)) {
    return null;
  }
  try {
    const parsed = OTPAuth.Secret.fromBase32(normalized);
    // Require at least 80 bits (10 bytes) of TOTP key material
    if (!parsed || parsed.bytes.byteLength < 10) {
      return null;
    }
    return parsed.base32;
  } catch {
    return null;
  }
}

export function parseAdminProvisioningConfig(
  rawEmail: string | undefined,
  rawPassword: string | undefined,
  rawMfaSecret: string | undefined,
): AdminProvisioningConfig {
  const emailRaw = (rawEmail || '').trim();
  const passwordRaw = (rawPassword || '').trim();
  const mfaRaw = (rawMfaSecret || '').trim();

  const providedCount = [emailRaw, passwordRaw, mfaRaw].filter(Boolean).length;
  if (providedCount === 0) {
    return { mode: 'none', email: '', initialPassword: '', mfaSecret: '' };
  }

  if (providedCount < 3) {
    const missing: string[] = [];
    if (!emailRaw) missing.push('ADMIN_EMAIL');
    if (!passwordRaw) missing.push('ADMIN_INITIAL_PASSWORD');
    if (!mfaRaw) missing.push('ADMIN_MFA_SECRET');
    return {
      mode: 'invalid',
      email: '',
      initialPassword: '',
      mfaSecret: '',
      error: `Partial admin provisioning configuration: missing ${missing.join(', ')}. All three variables are required together.`,
    };
  }

  const emailParsed = EmailSchema.safeParse(emailRaw);
  if (!emailParsed.success) {
    return {
      mode: 'invalid',
      email: '',
      initialPassword: '',
      mfaSecret: '',
      error: 'Invalid ADMIN_EMAIL format.',
    };
  }

  const passwordParsed = StrongPasswordSchema.safeParse(passwordRaw);
  if (!passwordParsed.success) {
    return {
      mode: 'invalid',
      email: '',
      initialPassword: '',
      mfaSecret: '',
      error: `Invalid ADMIN_INITIAL_PASSWORD: ${passwordParsed.error.issues[0]?.message || 'does not meet strength policy.'}`,
    };
  }

  const validatedMfa = validateBase32MfaSecret(mfaRaw);
  if (!validatedMfa) {
    return {
      mode: 'invalid',
      email: '',
      initialPassword: '',
      mfaSecret: '',
      error: 'Invalid ADMIN_MFA_SECRET: must be a valid Base32 TOTP secret (at least 16 Base32 chars).',
    };
  }

  return {
    mode: 'configured',
    email: emailParsed.data,
    initialPassword: passwordParsed.data,
    mfaSecret: validatedMfa,
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const isProduction =
    env.NODE_ENV === 'production' ||
    (env === process.env && env.npm_lifecycle_event === 'start');

  const sessionSecret = validateSessionSecret(env.SESSION_SECRET, isProduction);

  const allowedOrigins = new Set<string>();
  const appUrlOrigin = parseOriginStrict(env.APP_URL || '', 'APP_URL');
  if (appUrlOrigin) {
    allowedOrigins.add(appUrlOrigin);
  }

  for (const part of (env.ALLOWED_ORIGINS || '').split(',')) {
    const origin = parseOriginStrict(part, 'ALLOWED_ORIGINS');
    if (origin) {
      allowedOrigins.add(origin);
    }
  }

  if (!isProduction) {
    allowedOrigins.add('http://localhost:3000');
    allowedOrigins.add('http://127.0.0.1:3000');
  }

  const frameAncestors = validateFrameAncestors(env.FRAME_ANCESTORS, isProduction);
  const { siteKey: turnstileSiteKey, secretKey: turnstileSecretKey } = validateTurnstileConfig(
    env.TURNSTILE_SITE_KEY,
    env.TURNSTILE_SECRET_KEY,
  );

  const geminiRaw = (env.GEMINI_API_KEY || '').trim();
  const geminiApiKey = geminiRaw === 'MY_GEMINI_API_KEY' ? '' : geminiRaw;

  const adminProvisioning = parseAdminProvisioningConfig(
    env.ADMIN_EMAIL,
    env.ADMIN_INITIAL_PASSWORD,
    env.ADMIN_MFA_SECRET,
  );

  return {
    port: Number(env.PORT) || 3000,
    isProduction,
    dbPath: env.RYMAE_DB_PATH || '',
    sessionSecret,
    appUrl: appUrlOrigin || '',
    allowedOrigins,
    frameAncestors,
    turnstileSiteKey,
    turnstileSecretKey,
    geminiApiKey,
    adminProvisioning,
  };
}
