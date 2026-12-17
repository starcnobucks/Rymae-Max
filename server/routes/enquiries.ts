import crypto from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import type { ServerConfig } from '../config.ts';
import type { SecurityMonitor } from '../monitor.ts';
import {
  createRateLimiter,
  getClientIp,
  requireJsonContentType,
} from '../middleware/security.ts';

const ALLOWED_SERVICES = [
  'Full Modernisation Suite',
  'NEXUS',
  'NODE',
  'RE:FORM',
  'FORME',
  'FRAME',
  'DIALOGUE',
] as const;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_OR_SCRIPT_RE = /<[^>]*>|javascript:|data:text\/html/i;

function normalizeText(value: string, preserveNewlines = false): string {
  const nfkc = value.normalize('NFKC').replace(CONTROL_CHARS_RE, '');
  if (preserveNewlines) {
    return nfkc.replace(/\r\n/g, '\n').trim();
  }
  return nfkc.replace(/\s+/g, ' ').trim();
}

const EnquiryPayloadSchema = z
  .object({
    name: z
      .string()
      .transform((v) => normalizeText(v, false))
      .refine((v) => v.length >= 2 && v.length <= 120, {
        message: 'Name must be between 2 and 120 characters.',
      })
      .refine((v) => !HTML_TAG_OR_SCRIPT_RE.test(v), {
        message: 'Name contains unsupported characters.',
      }),
    email: z
      .string()
      .transform((v) => normalizeText(v, false).toLowerCase())
      .refine((v) => v.length <= 254, {
        message: 'Email must be 254 characters or fewer.',
      })
      .pipe(z.email({ message: 'Please enter a valid work email address.' })),
    service: z.enum(ALLOWED_SERVICES),
    message: z
      .string()
      .transform((v) => normalizeText(v, true))
      .refine((v) => v.length >= 10 && v.length <= 2000, {
        message: 'Message must be between 10 and 2000 characters.',
      })
      .refine((v) => !HTML_TAG_OR_SCRIPT_RE.test(v), {
        message: 'HTML tags or script URLs are not permitted in the message.',
      }),
    consentAccepted: z.literal(true, {
      error: 'Please accept the privacy notice before submitting.',
    }),
    website: z.string().max(200).optional().default(''),
    turnstileToken: z.string().max(2048).optional().default(''),
  })
  .strict();

const TurnstileVerifySchema = z.object({
  success: z.boolean(),
  'error-codes': z.array(z.string()).optional(),
});

async function verifyTurnstile(
  secretKey: string,
  token: string,
  remoteIp: string,
  fetchFn: typeof fetch = globalThis.fetch,
): Promise<{ ok: boolean; error?: 'invalid' | 'expired' | 'upstream' }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
      remoteip: remoteIp,
    });
    const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: 'upstream' };
    }
    const parsed = TurnstileVerifySchema.safeParse(await res.json());
    if (!parsed.success) {
      return { ok: false, error: 'invalid' };
    }
    if (!parsed.data.success) {
      const codes = parsed.data['error-codes'] || [];
      if (codes.includes('timeout-or-duplicate')) {
        return { ok: false, error: 'expired' };
      }
      return { ok: false, error: 'invalid' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'upstream' };
  } finally {
    clearTimeout(timer);
  }
}

export function createEnquiriesRouter(
  db: DatabaseSync,
  config: ServerConfig,
  monitor: SecurityMonitor,
  options?: {
    rateLimitMax?: number;
    rateLimitWindowMs?: number;
    turnstileFetch?: typeof fetch;
  },
): Router {
  const router = Router();

  const enquiryLimiter = createRateLimiter({
    max: options?.rateLimitMax ?? 5,
    windowMs: options?.rateLimitWindowMs ?? 15 * 60_000,
    keyPrefix: 'enquiry',
    eventType: 'RATE_LIMIT_EXCEEDED',
    monitor,
    message: 'Too many enquiries submitted from this connection. Please wait a few minutes.',
  });

  router.post(
    '/',
    requireJsonContentType,
    enquiryLimiter,
    async (req, res) => {
      const requestId = req.ctx?.requestId || 'unknown';
      const ipHash = req.ctx?.ipHash || 'unknown';

      const parsed = EnquiryPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] || 'form');
          if (!fieldErrors[field]) {
            fieldErrors[field] = issue.message;
          }
        }

        monitor.record({
          requestId,
          eventType: 'VALIDATION_FAILURE',
          severity: 'low',
          endpoint: '/api/enquiries',
          statusCode: 400,
          ipHash,
          detail: `Enquiry schema validation rejected (${Object.keys(fieldErrors).join(', ') || 'body'})`,
        });

        res.status(400).json({
          error: 'Please check the highlighted fields and try again.',
          fieldErrors,
        });
        return;
      }

      const data = parsed.data;

      // Honeypot check: automated bots filling hidden field are rejected silently
      if (data.website.trim().length > 0) {
        monitor.record({
          requestId,
          eventType: 'HONEYPOT_TRIGGERED',
          severity: 'medium',
          endpoint: '/api/enquiries',
          statusCode: 400,
          ipHash,
          detail: 'Hidden honeypot field populated on enquiry submission',
        });
        res.status(400).json({ error: 'Unable to process enquiry submission.' });
        return;
      }

      // Optional Cloudflare Turnstile server-side verification (requires paired keys)
      if (config.turnstileSiteKey && config.turnstileSecretKey) {
        const cleanToken = data.turnstileToken.trim();
        if (!cleanToken) {
          monitor.record({
            requestId,
            eventType: 'TURNSTILE_FAILURE',
            severity: 'low',
            endpoint: '/api/enquiries',
            statusCode: 400,
            ipHash,
            detail: 'Missing Turnstile verification token',
          });
          res.status(400).json({ error: 'Please complete the human verification check.' });
          return;
        }

        const verification = await verifyTurnstile(
          config.turnstileSecretKey,
          cleanToken,
          getClientIp(req),
          options?.turnstileFetch,
        );
        if (!verification.ok) {
          const isUpstream = verification.error === 'upstream';
          const isExpired = verification.error === 'expired';
          monitor.record({
            requestId,
            eventType: isUpstream ? 'EXTERNAL_API_FAILURE' : 'TURNSTILE_FAILURE',
            severity: isUpstream ? 'medium' : 'low',
            endpoint: '/api/enquiries',
            statusCode: isUpstream ? 503 : 400,
            ipHash,
            detail: isUpstream
              ? 'Turnstile verification service unavailable or timed out'
              : isExpired
                ? 'Turnstile verification token expired or already used'
                : 'Turnstile verification token rejected',
          });
          res.status(isUpstream ? 503 : 400).json({
            error: isUpstream
              ? 'Verification service is temporarily unavailable. Please try again shortly.'
              : isExpired
                ? 'Human verification expired. Please complete the check again.'
                : 'Human verification failed. Please refresh and try again.',
          });
          return;
        }
      }

      const id = `RYM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const createdAt = new Date().toISOString();

      db.prepare(
        `INSERT INTO enquiries (id, name, email, service, message, consent_accepted, ip_hash, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
      ).run(id, data.name, data.email, data.service, data.message, 1, ipHash, createdAt);

      res.status(201).json({
        referenceId: id,
        status: 'received',
        service: data.service,
        receivedAt: createdAt,
      });
    },
  );

  router.all('/', (_req, res) => {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
  });

  return router;
}
