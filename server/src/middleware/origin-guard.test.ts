import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createAuthOriginGuard, parseAllowedOrigins } from './origin-guard';

function buildApp(corsOrigin: string) {
  const app = express();
  app.set('trust proxy', 'uniquelocal,loopback');
  const origins = parseAllowedOrigins(corsOrigin);
  app.use('/api/auth', createAuthOriginGuard(origins));
  app.post('/api/auth/login', (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe('auth origin guard', () => {
  it('allows same-origin requests behind a TLS-terminating reverse proxy even if unlisted in CORS_ORIGIN', async () => {
    const app = buildApp('https://rpi4.tail07ee3d.ts.net:9000');
    const res = await request(app)
      .post('/api/auth/login')
      .set('Host', 'reels.axvrma.com')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://reels.axvrma.com')
      .set('Sec-Fetch-Site', 'same-origin');

    expect(res.status).toBe(200);
  });

  it('allows explicitly configured CORS_ORIGIN origins', async () => {
    const app = buildApp('https://rpi4.tail07ee3d.ts.net:9000,https://pc.tail07ee3d.ts.net:9000');
    const res = await request(app)
      .post('/api/auth/login')
      .set('Host', '127.0.0.1:9001')
      .set('Origin', 'https://rpi4.tail07ee3d.ts.net:9000')
      .set('Sec-Fetch-Site', 'same-site');

    expect(res.status).toBe(200);
  });

  it('rejects unlisted cross-origin and sec-fetch-site cross-site requests', async () => {
    const app = buildApp('https://rpi4.tail07ee3d.ts.net:9000');

    const badOrigin = await request(app)
      .post('/api/auth/login')
      .set('Host', 'reels.axvrma.com')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://invalid.example')
      .set('Sec-Fetch-Site', 'same-site');
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('ORIGIN_REJECTED');

    const crossSite = await request(app)
      .post('/api/auth/login')
      .set('Host', 'reels.axvrma.com')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://reels.axvrma.com')
      .set('Sec-Fetch-Site', 'cross-site');
    expect(crossSite.status).toBe(403);
  });

  it('rejects wildcard CORS_ORIGIN configuration', () => {
    expect(() => parseAllowedOrigins('*')).toThrow('CORS_ORIGIN must list explicit origins');
  });
});
