import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export type SecurityEventType =
  | 'VALIDATION_FAILURE'
  | 'RATE_LIMIT_EXCEEDED'
  | 'HONEYPOT_TRIGGERED'
  | 'TURNSTILE_FAILURE'
  | 'AUTH_FAILURE'
  | 'AUTH_LOCKOUT'
  | 'CSRF_REJECTED'
  | 'CORS_REJECTED'
  | 'SERVER_ERROR'
  | 'EXTERNAL_API_FAILURE'
  | 'UNUSUAL_VOLUME';

export type EventSeverity = 'info' | 'low' | 'medium' | 'high';

interface WindowCounter {
  timestamps: number[];
}

const THRESHOLDS: Partial<Record<SecurityEventType, { count: number; windowMs: number }>> = {
  VALIDATION_FAILURE: { count: 5, windowMs: 5 * 60_000 },
  AUTH_FAILURE: { count: 3, windowMs: 10 * 60_000 },
  RATE_LIMIT_EXCEEDED: { count: 3, windowMs: 10 * 60_000 },
  HONEYPOT_TRIGGERED: { count: 2, windowMs: 15 * 60_000 },
  SERVER_ERROR: { count: 3, windowMs: 5 * 60_000 },
  UNUSUAL_VOLUME: { count: 1, windowMs: 60_000 },
};

const SENSITIVE_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z\-_]{20,}/g,
  /sk-[0-9A-Za-z\-_]{16,}/g,
  /ghp_[0-9A-Za-z]{20,}/g,
  /Bearer\s+[0-9A-Za-z\-._~+/]+=*/gi,
  /(password|secret|token|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi,
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
];

export function redactText(raw: string): string {
  let sanitized = raw.replace(/[\r\n\t]+/g, ' ').slice(0, 240);
  for (const pattern of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }
  return sanitized;
}

export class SecurityMonitor {
  private readonly db: DatabaseSync;
  private readonly windows = new Map<string, WindowCounter>();
  private readonly volumeByIp = new Map<string, WindowCounter>();
  private lastPrunedAt = 0;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  trackTraffic(ipHash: string, requestId: string, endpoint: string): void {
    const now = Date.now();
    const bucket = this.volumeByIp.get(ipHash) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < 60_000);
    bucket.timestamps.push(now);
    this.volumeByIp.set(ipHash, bucket);

    if (bucket.timestamps.length === 100) {
      this.record({
        requestId,
        eventType: 'UNUSUAL_VOLUME',
        severity: 'high',
        endpoint,
        statusCode: 429,
        ipHash,
        detail: 'Unusual request burst exceeded 100 requests per minute from single client hash',
      });
    }

    if (this.volumeByIp.size > 2000) {
      for (const [key, val] of this.volumeByIp.entries()) {
        if (val.timestamps.length === 0 || now - val.timestamps[val.timestamps.length - 1] > 60_000) {
          this.volumeByIp.delete(key);
        }
      }
    }
  }

  record(params: {
    requestId: string;
    eventType: SecurityEventType;
    severity: EventSeverity;
    endpoint: string;
    statusCode: number;
    ipHash: string;
    detail: string;
  }): void {
    const now = Date.now();
    const timestamp = new Date(now).toISOString();
    const safeDetail = redactText(params.detail);
    const safeEndpoint = redactText(params.endpoint).slice(0, 100);

    let alertTriggered = false;
    const rule = THRESHOLDS[params.eventType];
    if (rule) {
      const key = `${params.eventType}:${params.ipHash}`;
      const counter = this.windows.get(key) || { timestamps: [] };
      counter.timestamps = counter.timestamps.filter((ts) => now - ts < rule.windowMs);
      counter.timestamps.push(now);
      this.windows.set(key, counter);
      if (counter.timestamps.length >= rule.count) {
        alertTriggered = true;
      }
    }

    try {
      this.db
        .prepare(
          `INSERT INTO security_events
            (id, timestamp, request_id, event_type, severity, endpoint, status_code, ip_hash, alert_triggered, detail)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          crypto.randomUUID(),
          timestamp,
          params.requestId,
          params.eventType,
          alertTriggered ? 'high' : params.severity,
          safeEndpoint,
          params.statusCode,
          params.ipHash,
          alertTriggered ? 1 : 0,
          safeDetail,
        );

      if (now - this.lastPrunedAt > 60 * 60_000) {
        this.lastPrunedAt = now;
        const cutoff = new Date(now - 30 * 24 * 60 * 60_000).toISOString();
        this.db.prepare('DELETE FROM security_events WHERE timestamp < ?').run(cutoff);
      }
    } catch {
      // Never let telemetry writes fail user requests
    }

    if (alertTriggered || params.severity === 'high') {
      const structured = {
        level: 'WARN',
        alert: alertTriggered ? 'SECURITY_THRESHOLD_EXCEEDED' : 'HIGH_SEVERITY_EVENT',
        timestamp,
        requestId: params.requestId,
        eventType: params.eventType,
        endpoint: safeEndpoint,
        statusCode: params.statusCode,
        ipHash: params.ipHash,
        detail: safeDetail,
      };
      console.warn(JSON.stringify(structured));
    }
  }
}
