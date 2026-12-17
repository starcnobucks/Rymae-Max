import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import * as OTPAuth from 'otpauth';
import { createApp } from '../server.ts';
import { loadConfig } from '../server/config.ts';
import { createDatabase } from '../server/db.ts';

const TEST_SESSION_SECRET = 'rymae-test-persistent-session-secret-0123456789abcdef';

let baseUrl = '';
let tempDir = '';
let serverHandle: ReturnType<import('express').Express['listen']> | null = null;
let dbHandle: import('node:sqlite').DatabaseSync | null = null;

function generateTotp(secretBase32: string): string {
  const totp = new OTPAuth.TOTP({
    issuer: 'RYMAE',
    label: 'Admin',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
  return totp.generate();
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rymae-sec-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const testConfig = loadConfig({
    NODE_ENV: 'production',
    SESSION_SECRET: TEST_SESSION_SECRET,
    APP_URL: 'https://rymae-trusted.example',
    ALLOWED_ORIGINS: 'https://rymae-trusted.example',
    RYMAE_DB_PATH: dbPath,
  });

  const db = createDatabase(dbPath);
  dbHandle = db;
  const { app } = await createApp({
    config: testConfig,
    db,
    enquiryRateLimitMax: 5,
    enquiryRateLimitWindowMs: 60_000,
    mountFrontend: false,
  });

  serverHandle = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => {
    serverHandle!.once('listening', () => resolve());
  });
  const addr = serverHandle.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(() => {
  serverHandle?.close();
  dbHandle?.close();
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('RYMAE Configuration & Session Validation', () => {
  it('requires persistent, strong SESSION_SECRET in production and preserves sessions across restarts', async () => {
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production' }),
      /SESSION_SECRET/,
    );
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'short-secret' }),
      /SESSION_SECRET/,
    );
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }),
      /SESSION_SECRET/,
    );
    assert.throws(
      () => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'MY_SESSION_SECRET' }),
      /SESSION_SECRET/,
    );

    const cfg1 = loadConfig({ NODE_ENV: 'production', SESSION_SECRET: TEST_SESSION_SECRET });
    const cfg2 = loadConfig({ NODE_ENV: 'production', SESSION_SECRET: TEST_SESSION_SECRET });
    assert.deepEqual(cfg1.sessionSecret, cfg2.sessionSecret);
    assert.equal(cfg1.sessionSecret.byteLength, 32);

    // Verify an admin session persists across a simulated production server restart
    const restartDb = createDatabase(':memory:');
    try {
      const mfaSecret = new OTPAuth.Secret({ size: 20 }).base32;
      const bootEnv = {
        NODE_ENV: 'production',
        SESSION_SECRET: TEST_SESSION_SECRET,
        ADMIN_EMAIL: 'restart@rymae.studio',
        ADMIN_INITIAL_PASSWORD: 'Strong!Password#2026',
        ADMIN_MFA_SECRET: mfaSecret,
      };

      const app1 = (await createApp({ config: loadConfig(bootEnv), db: restartDb, mountFrontend: false })).app;
      const srv1 = app1.listen(0, '127.0.0.1');
      await new Promise<void>((r) => srv1.once('listening', () => r()));
      let cookie = '';
      try {
        const port1 = (srv1.address() as AddressInfo).port;
        const loginRes = await fetch(`http://127.0.0.1:${port1}/api/admin/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'restart@rymae.studio',
            password: 'Strong!Password#2026',
            totpCode: generateTotp(mfaSecret),
          }),
        });
        assert.equal(loginRes.status, 200);
        cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
        assert.ok(cookie.startsWith('rymae_admin_session='));
      } finally {
        srv1.close();
      }

      const app2 = (await createApp({ config: loadConfig(bootEnv), db: restartDb, mountFrontend: false })).app;
      const srv2 = app2.listen(0, '127.0.0.1');
      await new Promise<void>((r) => srv2.once('listening', () => r()));
      try {
        const port2 = (srv2.address() as AddressInfo).port;
        const afterRestart = await fetch(`http://127.0.0.1:${port2}/api/admin/enquiries`, {
          headers: { Cookie: cookie },
        });
        assert.equal(afterRestart.status, 200);
      } finally {
        srv2.close();
      }
    } finally {
      restartDb.close();
    }
  });

  it('validates CSP FRAME_ANCESTORS against injection and supports production none override', async () => {
    const devDefault = loadConfig({ NODE_ENV: 'development' });
    assert.equal(devDefault.frameAncestors, "'self' https://aistudio.google.com");

    const prodNone = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      FRAME_ANCESTORS: "'none'",
    });
    assert.equal(prodNone.frameAncestors, "'none'");

    const prodCustom = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      FRAME_ANCESTORS: "'self' https://aistudio.google.com https://portal.rymae.studio",
    });
    assert.equal(
      prodCustom.frameAncestors,
      "'self' https://aistudio.google.com https://portal.rymae.studio",
    );

    const invalidInputs = [
      "'self'; script-src 'unsafe-inline'",
      "https://ok.example\nX-Injected: 1",
      '*',
      "'none' https://aistudio.google.com",
      'http://insecure.example',
      'https://evil.example/path',
    ];
    for (const badValue of invalidInputs) {
      assert.throws(
        () =>
          loadConfig({
            NODE_ENV: 'production',
            SESSION_SECRET: TEST_SESSION_SECRET,
            FRAME_ANCESTORS: badValue,
          }),
        /FRAME_ANCESTORS/,
      );
    }

    // Verify 'none' is emitted without weakening other CSP directives
    const memDb = createDatabase(':memory:');
    try {
      const { app } = await createApp({ config: prodNone, db: memDb, mountFrontend: false });
      const srv = app.listen(0, '127.0.0.1');
      await new Promise<void>((r) => srv.once('listening', () => r()));
      try {
        const port = (srv.address() as AddressInfo).port;
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);
        const csp = res.headers.get('content-security-policy') || '';
        assert.ok(csp.includes("frame-ancestors 'none'"));
        assert.ok(csp.includes("object-src 'none'"));
        assert.ok(csp.includes("base-uri 'self'"));
        assert.ok(!csp.includes("'unsafe-eval'"));
      } finally {
        srv.close();
      }
    } finally {
      memDb.close();
    }
  });

  it('requires TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY to be paired', () => {
    assert.throws(
      () => loadConfig({ TURNSTILE_SITE_KEY: '1x00000000000000000000AA' }),
      /TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY/,
    );
    assert.throws(
      () => loadConfig({ TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA' }),
      /TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY/,
    );

    const paired = loadConfig({
      TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
      TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
    });
    assert.equal(paired.turnstileSiteKey, '1x00000000000000000000AA');
    assert.equal(paired.turnstileSecretKey, '1x0000000000000000000000000000000AA');
  });
});

describe('RYMAE Turnstile Enquiry Verification', () => {
  it('enforces valid, invalid, expired, and missing Turnstile verification tokens and hides the secret key', async () => {
    const siteKey = '1x00000000000000000000AA';
    const secretKey = 'turnstile-super-secret-value-never-leak';
    const cfg = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      TURNSTILE_SITE_KEY: siteKey,
      TURNSTILE_SECRET_KEY: secretKey,
    });
    const db = createDatabase(':memory:');
    let capturedFormBody = '';

    const mockFetch: typeof fetch = async (_url, init) => {
      capturedFormBody = String(init?.body || '');
      const params = new URLSearchParams(capturedFormBody);
      const token = params.get('response');
      if (token === 'valid-token') {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      if (token === 'expired-token') {
        return new Response(
          JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
        { status: 200 },
      );
    };

    const { app } = await createApp({
      config: cfg,
      db,
      enquiryRateLimitMax: 20,
      turnstileFetch: mockFetch,
      mountFrontend: false,
    });
    const srv = app.listen(0, '127.0.0.1');
    await new Promise<void>((r) => srv.once('listening', () => r()));

    try {
      const port = (srv.address() as AddressInfo).port;
      const url = `http://127.0.0.1:${port}`;

      // Public config exposes siteKey only, never secretKey
      const pubRes = await fetch(`${url}/api/public-config`);
      const pubBody = (await pubRes.json()) as { turnstileSiteKey: string | null };
      assert.equal(pubBody.turnstileSiteKey, siteKey);
      assert.ok(!JSON.stringify(pubBody).includes(secretKey));

      const basePayload = {
        name: 'Kira Sato',
        email: 'kira@rymae.studio',
        service: 'NEXUS',
        message: 'Testing Turnstile server-side enforcement across token states.',
        consentAccepted: true,
      };

      // 1. Missing token -> 400
      const missingRes = await fetch(`${url}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, turnstileToken: '' }),
      });
      assert.equal(missingRes.status, 400);

      // 2. Invalid token -> 400
      const invalidRes = await fetch(`${url}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, turnstileToken: 'invalid-token' }),
      });
      assert.equal(invalidRes.status, 400);
      const invalidJson = (await invalidRes.json()) as { error: string };
      assert.match(invalidJson.error, /Human verification failed/);

      // 3. Expired token -> 400
      const expiredRes = await fetch(`${url}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, turnstileToken: 'expired-token' }),
      });
      assert.equal(expiredRes.status, 400);
      const expiredJson = (await expiredRes.json()) as { error: string };
      assert.match(expiredJson.error, /expired/);

      // 4. Valid token -> 201
      const validRes = await fetch(`${url}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, turnstileToken: 'valid-token' }),
      });
      assert.equal(validRes.status, 201);
      assert.ok(capturedFormBody.includes(`secret=${encodeURIComponent(secretKey)}`));
      assert.ok(capturedFormBody.includes('response=valid-token'));

      // Secret key must never appear in stored security events
      const events = db.prepare('SELECT detail FROM security_events').all() as { detail: string }[];
      for (const evt of events) {
        assert.ok(!evt.detail.includes(secretKey));
      }
    } finally {
      srv.close();
      db.close();
    }
  });
});

describe('RYMAE Admin Provisioning Safety & Restart Behaviour', () => {
  it('handles partial or invalid admin config safely without locking out first-run claim', async () => {
    const partialConfigs = [
      { ADMIN_INITIAL_PASSWORD: 'Strong!Password#2026' },
      { ADMIN_EMAIL: 'admin@rymae.studio', ADMIN_INITIAL_PASSWORD: 'Strong!Password#2026' },
      {
        ADMIN_EMAIL: 'not-an-email',
        ADMIN_INITIAL_PASSWORD: 'Strong!Password#2026',
        ADMIN_MFA_SECRET: new OTPAuth.Secret({ size: 20 }).base32,
      },
      {
        ADMIN_EMAIL: 'admin@rymae.studio',
        ADMIN_INITIAL_PASSWORD: 'weak',
        ADMIN_MFA_SECRET: new OTPAuth.Secret({ size: 20 }).base32,
      },
      {
        ADMIN_EMAIL: 'admin@rymae.studio',
        ADMIN_INITIAL_PASSWORD: 'Strong!Password#2026',
        ADMIN_MFA_SECRET: 'INVALID-NOT-BASE32-0189',
      },
    ];

    for (const partialEnv of partialConfigs) {
      const db = createDatabase(':memory:');
      const cfg = loadConfig({
        NODE_ENV: 'production',
        SESSION_SECRET: TEST_SESSION_SECRET,
        ...partialEnv,
      });
      const { app } = await createApp({ config: cfg, db, mountFrontend: false });
      const srv = app.listen(0, '127.0.0.1');
      await new Promise<void>((r) => srv.once('listening', () => r()));

      try {
        const port = (srv.address() as AddressInfo).port;
        const statusRes = await fetch(`http://127.0.0.1:${port}/api/admin/status`);
        assert.equal(statusRes.status, 200);
        const status = (await statusRes.json()) as {
          setupRequired: boolean;
          authenticated: boolean;
        };
        assert.equal(status.setupRequired, true);
        assert.equal(status.authenticated, false);

        // First-run claim must still succeed (no lockout)
        const initRes = await fetch(`http://127.0.0.1:${port}/api/admin/setup/init`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        assert.equal(initRes.status, 200);
      } finally {
        srv.close();
        db.close();
      }
    }
  });

  it('provisions admin insert-only and never overwrites credentials on restart', async () => {
    const db = createDatabase(':memory:');
    const originalMfa = new OTPAuth.Secret({ size: 20 }).base32;
    const originalPassword = 'Initial!Strong#Password1';

    const cfg1 = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      ADMIN_EMAIL: 'chief@rymae.studio',
      ADMIN_INITIAL_PASSWORD: originalPassword,
      ADMIN_MFA_SECRET: originalMfa,
    });

    const app1 = (await createApp({ config: cfg1, db, mountFrontend: false })).app;
    const srv1 = app1.listen(0, '127.0.0.1');
    await new Promise<void>((r) => srv1.once('listening', () => r()));
    try {
      const port1 = (srv1.address() as AddressInfo).port;

      // First-run claim is locked once admin is provisioned
      const statusRes = await fetch(`http://127.0.0.1:${port1}/api/admin/status`);
      const status = (await statusRes.json()) as { setupRequired: boolean };
      assert.equal(status.setupRequired, false);

      const setupInit = await fetch(`http://127.0.0.1:${port1}/api/admin/setup/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(setupInit.status, 403);
    } finally {
      srv1.close();
    }

    // Restart with changed ADMIN_* env vars: existing hash & MFA secret MUST NOT change
    const newMfa = new OTPAuth.Secret({ size: 20 }).base32;
    const newPassword = 'Rotated!Override#Attempt9';
    const cfg2 = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      ADMIN_EMAIL: 'chief@rymae.studio',
      ADMIN_INITIAL_PASSWORD: newPassword,
      ADMIN_MFA_SECRET: newMfa,
    });

    const app2 = (await createApp({ config: cfg2, db, mountFrontend: false })).app;
    const srv2 = app2.listen(0, '127.0.0.1');
    await new Promise<void>((r) => srv2.once('listening', () => r()));
    try {
      const port2 = (srv2.address() as AddressInfo).port;

      // New env password/MFA must fail
      const failLogin = await fetch(`http://127.0.0.1:${port2}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'chief@rymae.studio',
          password: newPassword,
          totpCode: generateTotp(newMfa),
        }),
      });
      assert.equal(failLogin.status, 401);

      // Original password + original MFA must still succeed
      const okLogin = await fetch(`http://127.0.0.1:${port2}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'chief@rymae.studio',
          password: originalPassword,
          totpCode: generateTotp(originalMfa),
        }),
      });
      assert.equal(okLogin.status, 200);
    } finally {
      srv2.close();
      db.close();
    }
  });
});

describe('RYMAE Core Security Controls', () => {
  it('emits hardened security headers, CSP nonce, and no-store on API responses', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { 'x-forwarded-proto': 'https' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(res.headers.get('permissions-policy')?.includes('camera=()'));
    assert.ok(res.headers.get('cache-control')?.includes('no-store'));
    assert.ok(res.headers.get('strict-transport-security')?.includes('max-age=31536000'));
    const csp = res.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("object-src 'none'"));
    assert.ok(csp.includes("base-uri 'self'"));
    assert.ok(csp.includes('frame-ancestors'));
    assert.ok(csp.includes('https://lh3.googleusercontent.com'));
    assert.ok(csp.includes('https://lh3.google.com'));
    assert.ok(!csp.includes("'unsafe-eval'"));
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  it('rejects untrusted CORS origins and allows explicitly trusted origins', async () => {
    const blocked = await fetch(`${baseUrl}/api/public-config`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);

    const allowed = await fetch(`${baseUrl}/api/public-config`, {
      headers: { Origin: 'https://rymae-trusted.example' },
    });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://rymae-trusted.example');
    assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
  });

  it('validates enquiry inputs when Turnstile is disabled, rejects XSS/oversized/honeypot/wrong content-type, and rate-limits floods', async () => {
    const pubRes = await fetch(`${baseUrl}/api/public-config`);
    assert.deepEqual(await pubRes.json(), { turnstileSiteKey: null });

    const wrongMethod = await fetch(`${baseUrl}/api/enquiries`, { method: 'GET' });
    assert.equal(wrongMethod.status, 405);

    const wrongType = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    });
    assert.equal(wrongType.status, 415);

    const xssRes = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'bad-email',
        service: 'NEXUS',
        message: '<script>alert(1)</script> Need help',
        consentAccepted: true,
        role: 'admin',
      }),
    });
    assert.equal(xssRes.status, 400);

    const oversized = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        service: 'NEXUS',
        message: 'A'.repeat(20_000),
        consentAccepted: true,
      }),
    });
    assert.equal(oversized.status, 413);

    const honeypot = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot User',
        email: 'bot@example.com',
        service: 'NEXUS',
        message: 'Automated message exceeding ten chars.',
        consentAccepted: true,
        website: 'https://spam.example',
      }),
    });
    assert.equal(honeypot.status, 400);

    for (let i = 0; i < 3; i += 1) {
      const okRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Ada Lovelace',
          email: 'ada@analytical.org',
          service: 'NEXUS',
          message: 'We want to automate support triage with multi-agent AI.',
          consentAccepted: true,
        }),
      });
      assert.equal(okRes.status, 201);
      const body = (await okRes.json()) as { referenceId: string };
      assert.match(body.referenceId, /^RYM-[A-Z0-9]{8}$/);
    }

    const rateLimited = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ada Lovelace',
        email: 'ada@analytical.org',
        service: 'NEXUS',
        message: 'Repeated submission testing rate limiter.',
        consentAccepted: true,
      }),
    });
    assert.equal(rateLimited.status, 429);
    assert.ok(Number(rateLimited.headers.get('retry-after')) >= 1);
  });

  it('rejects unauthorised admin API requests and enforces MFA claim, TOTP login, CSRF, and session revocation', async () => {
    const protectedEndpoints: Array<[string, string]> = [
      ['GET', '/api/admin/enquiries'],
      ['PATCH', '/api/admin/enquiries/RYM-12345678'],
      ['GET', '/api/admin/security-events'],
      ['GET', '/api/admin/audit-logs'],
      ['POST', '/api/admin/logout'],
      ['POST', '/api/admin/sessions/revoke-all'],
    ];
    for (const [method, endpoint] of protectedEndpoints) {
      const unauth = await fetch(`${baseUrl}${endpoint}`, {
        method,
        headers: method !== 'GET' ? { 'Content-Type': 'application/json' } : undefined,
        body: method !== 'GET' ? JSON.stringify({}) : undefined,
      });
      assert.equal(unauth.status, 401, `${method} ${endpoint} must return 401 when unauthenticated`);
    }

    // Initialize MFA setup and complete first-run claim
    const initRes = await fetch(`${baseUrl}/api/admin/setup/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(initRes.status, 200);
    const { mfaSecret } = (await initRes.json()) as { mfaSecret: string };

    const claimRes = await fetch(`${baseUrl}/api/admin/setup/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@rymae.studio',
        password: 'Strong!Password#2026',
        totpCode: generateTotp(mfaSecret),
      }),
    });
    assert.equal(claimRes.status, 201);
    const cookieHeader = claimRes.headers.get('set-cookie') || '';
    const sessionCookie = cookieHeader.split(';')[0];
    assert.ok(cookieHeader.includes('HttpOnly'));
    const claimBody = (await claimRes.json()) as { csrfToken: string };

    // Setup endpoint locks permanently once claimed
    const relockRes = await fetch(`${baseUrl}/api/admin/setup/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(relockRes.status, 403);

    // Create a second session via TOTP MFA login to test revoke-all later
    const login2Res = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@rymae.studio',
        password: 'Strong!Password#2026',
        totpCode: generateTotp(mfaSecret),
      }),
    });
    assert.equal(login2Res.status, 200);
    const session2Cookie = (login2Res.headers.get('set-cookie') || '').split(';')[0];

    // Authenticated admin can fetch enquiries
    const listRes = await fetch(`${baseUrl}/api/admin/enquiries`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(listRes.status, 200);
    const { enquiries } = (await listRes.json()) as { enquiries: { id: string }[] };
    assert.ok(enquiries.length >= 1);

    // State-changing PATCH without CSRF token is rejected (403)
    const noCsrf = await fetch(`${baseUrl}/api/admin/enquiries/${enquiries[0].id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ status: 'reviewed' }),
    });
    assert.equal(noCsrf.status, 403);

    // State-changing PATCH with valid CSRF token succeeds
    const withCsrf = await fetch(`${baseUrl}/api/admin/enquiries/${enquiries[0].id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        'X-CSRF-Token': claimBody.csrfToken,
      },
      body: JSON.stringify({ status: 'reviewed' }),
    });
    assert.equal(withCsrf.status, 200);

    // Security monitor returns redacted data
    const monitorRes = await fetch(`${baseUrl}/api/admin/security-events`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(monitorRes.status, 200);
    const monitorJson = JSON.stringify(await monitorRes.json());
    assert.ok(!monitorJson.includes('Strong!Password#2026'));
    assert.ok(!monitorJson.includes(mfaSecret));
    assert.ok(!monitorJson.includes('ada@analytical.org'));

    // Revoke all sessions server-side and verify both cookies are invalidated
    const revokeAllRes = await fetch(`${baseUrl}/api/admin/sessions/revoke-all`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        'X-CSRF-Token': claimBody.csrfToken,
      },
      body: JSON.stringify({}),
    });
    assert.equal(revokeAllRes.status, 200);

    const postRevoke1 = await fetch(`${baseUrl}/api/admin/enquiries`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(postRevoke1.status, 401);

    const postRevoke2 = await fetch(`${baseUrl}/api/admin/enquiries`, {
      headers: { Cookie: session2Cookie },
    });
    assert.equal(postRevoke2.status, 401);
  });

  it('rejects incorrect admin credentials and locks admin account after 5 failed login attempts (423 Locked)', async () => {
    for (let i = 0; i < 4; i += 1) {
      const failRes = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'owner@rymae.studio',
          password: 'WrongPassword!123',
          totpCode: '000000',
        }),
      });
      assert.equal(failRes.status, 401);
    }

    const lockedRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@rymae.studio',
        password: 'WrongPassword!123',
        totpCode: '000000',
      }),
    });
    assert.equal(lockedRes.status, 423);
  });

  it('returns sanitized 400 error on malformed JSON without stack traces', async () => {
    const res = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    assert.equal(res.status, 400);
    const text = await res.text();
    assert.ok(!text.includes('SyntaxError'));
    assert.ok(!text.includes('node_modules'));
  });

  it('injects matching per-request CSP nonce into production HTML scripts', async () => {
    if (!fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'))) {
      return;
    }
    const cfg = loadConfig({
      NODE_ENV: 'production',
      SESSION_SECRET: TEST_SESSION_SECRET,
      RYMAE_DB_PATH: ':memory:',
    });
    const { app: prodApp } = await createApp({
      config: cfg,
      db: createDatabase(':memory:'),
      mountFrontend: true,
    });
    const srv = prodApp.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => srv.once('listening', () => resolve()));
    try {
      const port = (srv.address() as AddressInfo).port;
      const res = await fetch(`http://127.0.0.1:${port}/`);
      assert.equal(res.status, 200);
      const csp = res.headers.get('content-security-policy') || '';
      const match = csp.match(/'nonce-([^']+)'/);
      assert.ok(match && match[1]);
      const html = await res.text();
      assert.ok(html.includes(`<script nonce="${match[1]}"`));
    } finally {
      srv.close();
    }
  });
});
