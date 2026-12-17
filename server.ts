import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import type { DatabaseSync } from 'node:sqlite';
import { loadConfig, type ServerConfig } from './server/config.ts';
import { createDatabase } from './server/db.ts';
import {
  attachRequestContext,
  createCorsMiddleware,
  createRateLimiter,
  isHttpsRequest,
} from './server/middleware/security.ts';
import { SecurityMonitor } from './server/monitor.ts';
import { createAdminRouter, seedConfiguredAdminIfPresent } from './server/routes/admin.ts';
import { createEnquiriesRouter } from './server/routes/enquiries.ts';

export interface CreateAppOptions {
  config?: ServerConfig;
  db?: DatabaseSync;
  enquiryRateLimitMax?: number;
  enquiryRateLimitWindowMs?: number;
  turnstileFetch?: typeof fetch;
  mountFrontend?: boolean;
}

export async function createApp(options: CreateAppOptions = {}): Promise<{
  app: Express;
  db: DatabaseSync;
  config: ServerConfig;
  monitor: SecurityMonitor;
}> {
  const config = options.config || loadConfig();
  const db = options.db || createDatabase(config.dbPath || undefined);
  const monitor = new SecurityMonitor(db);

  await seedConfiguredAdminIfPresent(db, config);

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(attachRequestContext(config, monitor));

  // Per-request CSP nonce + HTTP security headers
  app.use((req, res, next) => {
    const nonce = crypto.randomBytes(16).toString('base64');
    res.locals.cspNonce = nonce;

    const turnstileEnabled = Boolean(config.turnstileSiteKey && config.turnstileSecretKey);
    const turnstileOrigin = turnstileEnabled ? ' https://challenges.cloudflare.com' : '';
    const scriptSrc = config.isProduction
      ? `'self' 'nonce-${nonce}'${turnstileOrigin}`
      : `'self' 'nonce-${nonce}'${turnstileOrigin}`;

    const cspDirectives = [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.googleusercontent.com https://lh3.google.com https://*.google.com https://*.ggpht.com",
      `connect-src 'self'${turnstileOrigin}`,
      `frame-src${turnstileOrigin ? ` 'self'${turnstileOrigin}` : " 'none'"}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      `frame-ancestors ${config.frameAncestors}`,
      ...(config.isProduction && isHttpsRequest(req) ? ['upgrade-insecure-requests'] : []),
    ].join('; ');

    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      hsts: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      crossOriginResourcePolicy: { policy: 'same-site' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })(req, res, () => {
      res.setHeader('Content-Security-Policy', cspDirectives);
      res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
      if (config.isProduction && isHttpsRequest(req)) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
      next();
    });
  });

  // No-store caching and strict CORS on all API routes
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });
  app.use('/api', createCorsMiddleware(config, monitor));

  const apiGeneralLimiter = createRateLimiter({
    max: 60,
    windowMs: 60_000,
    keyPrefix: 'api-general',
    monitor,
  });
  app.use('/api', apiGeneralLimiter);

  app.use(express.json({ limit: '16kb', strict: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/public-config', (_req, res) => {
    const turnstileEnabled = Boolean(config.turnstileSiteKey && config.turnstileSecretKey);
    res.json({
      turnstileSiteKey: turnstileEnabled ? config.turnstileSiteKey : null,
    });
  });

  app.use(
    '/api/enquiries',
    createEnquiriesRouter(db, config, monitor, {
      rateLimitMax: options.enquiryRateLimitMax,
      rateLimitWindowMs: options.enquiryRateLimitWindowMs,
      turnstileFetch: options.turnstileFetch,
    }),
  );

  app.use('/api/admin', createAdminRouter(db, config, monitor));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (options.mountFrontend !== false) {
    if (!config.isProduction) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'custom',
      });
      app.use(vite.middlewares);

      app.get('*', async (req, res, next) => {
        try {
          const indexPath = path.resolve(process.cwd(), 'index.html');
          const rawHtml = fs.readFileSync(indexPath, 'utf8');
          const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          const nonce = String(res.locals.cspNonce || '');
          const withNonce = transformed.replace(/<script\b/g, `<script nonce="${nonce}"`);
          res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(withNonce);
        } catch (err) {
          next(err);
        }
      });
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      const distIndex = path.join(distDir, 'index.html');

      app.use(
        express.static(distDir, {
          index: false,
          maxAge: '1d',
        }),
      );

      app.get('*', (_req, res, next) => {
        try {
          if (!fs.existsSync(distIndex)) {
            res.status(404).send('Build output not found.');
            return;
          }
          const rawHtml = fs.readFileSync(distIndex, 'utf8');
          const nonce = String(res.locals.cspNonce || '');
          const withNonce = rawHtml.replace(/<script\b/g, `<script nonce="${nonce}"`);
          res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(withNonce);
        } catch (err) {
          next(err);
        }
      });
    }
  }

  // Safe centralized error handler — never leaks stack traces or secrets
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = req.ctx?.requestId || 'unknown';
    const ipHash = req.ctx?.ipHash || 'unknown';

    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Request payload exceeds the maximum allowed size.' });
      return;
    }

    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      monitor.record({
        requestId,
        eventType: 'VALIDATION_FAILURE',
        severity: 'low',
        endpoint: req.originalUrl || req.path,
        statusCode: 400,
        ipHash,
        detail: 'Malformed JSON request body',
      });
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }

    monitor.record({
      requestId,
      eventType: 'SERVER_ERROR',
      severity: 'high',
      endpoint: req.originalUrl || req.path,
      statusCode: 500,
      ipHash,
      detail: err instanceof Error ? err.message : 'Unexpected server error',
    });

    if (res.headersSent) {
      return;
    }

    res.status(500).json({
      error: 'An unexpected error occurred. Please try again later.',
      requestId,
    });
  });

  return { app, db, config, monitor };
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const { app, config } = await createApp();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`RYMAE server listening on http://0.0.0.0:${config.port}`);
  });
}
