import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type EnquiryStatus = 'new' | 'reviewed' | 'archived';

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  service: string;
  message: string;
  consent_accepted: number;
  ip_hash: string;
  status: EnquiryStatus;
  created_at: string;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  role: 'admin';
  password_hash: string;
  mfa_secret: string;
  mfa_enabled: number;
  failed_attempts: number;
  locked_until: string | null;
  created_at: string;
}

export interface AdminSessionRecord {
  id_hash: string;
  admin_id: string;
  csrf_token: string;
  expires_at: string;
  revoked: number;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_id: string;
  action: string;
  target_id: string | null;
  ip_hash: string;
  detail: string;
  created_at: string;
}

export interface SecurityEventRecord {
  id: string;
  timestamp: string;
  request_id: string;
  event_type: string;
  severity: 'info' | 'low' | 'medium' | 'high';
  endpoint: string;
  status_code: number;
  ip_hash: string;
  alert_triggered: number;
  detail: string;
}

export function createDatabase(customPath?: string): DatabaseSync {
  const targetPath =
    customPath || path.resolve(process.cwd(), 'data', 'rymae.sqlite');
  const dir = path.dirname(targetPath);

  if (targetPath !== ':memory:') {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      service TEXT NOT NULL,
      message TEXT NOT NULL,
      consent_accepted INTEGER NOT NULL DEFAULT 1,
      ip_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      password_hash TEXT NOT NULL,
      mfa_secret TEXT NOT NULL,
      mfa_enabled INTEGER NOT NULL DEFAULT 1,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT,
      ip_hash TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      request_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      ip_hash TEXT NOT NULL,
      alert_triggered INTEGER NOT NULL DEFAULT 0,
      detail TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_admin ON admin_sessions(admin_id);
    CREATE INDEX IF NOT EXISTS idx_security_events_ts ON security_events(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs(created_at DESC);
  `);

  if (targetPath !== ':memory:' && fs.existsSync(targetPath)) {
    try {
      fs.chmodSync(targetPath, 0o600);
    } catch {
      // Ignore chmod issues on unsupported filesystems
    }
  }

  return db;
}

export function hashIdentifier(value: string, secret: Buffer): string {
  return crypto.createHmac('sha256', secret).update(value).digest('hex').slice(0, 24);
}

export function hashSessionToken(token: string, secret: Buffer): string {
  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}
