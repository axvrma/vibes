import type { NextFunction, Request, Response } from 'express';

const DEFAULT_ORIGINS = 'http://localhost:4200,http://localhost:9001,http://127.0.0.1:9001';
const SAFE_HOST_PATTERN = /^(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])(?::\d{1,5})?$/;

/**
 * Parses a comma-separated CORS_ORIGIN allowlist and rejects wildcard entries.
 */
export function parseAllowedOrigins(raw?: string): string[] {
  const origins = (raw || DEFAULT_ORIGINS)
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error('CORS_ORIGIN must list explicit origins');
  }

  return origins;
}

/**
 * Derives the effective origin of the incoming request from its protocol and Host header.
 */
export function resolveRequestOrigin(req: Pick<Request, 'protocol' | 'get'>): string | undefined {
  const host = req.get('host')?.trim();
  if (!host || !SAFE_HOST_PATTERN.test(host)) {
    return undefined;
  }

  try {
    return new URL(`${req.protocol}://${host}`).origin;
  } catch {
    return undefined;
  }
}

/**
 * Allows requests with no Origin header, an explicitly configured origin, or a matching same-origin Host.
 */
export function isOriginAllowed(
  origin: string | undefined,
  req: Pick<Request, 'protocol' | 'get'>,
  allowedOrigins: string[],
): boolean {
  if (!origin) {
    return true;
  }
  if (allowedOrigins.includes(origin)) {
    return true;
  }
  const selfOrigin = resolveRequestOrigin(req);
  return Boolean(selfOrigin && origin === selfOrigin);
}

/**
 * Blocks cross-site state-changing requests to cookie-backed authentication endpoints.
 */
export function createAuthOriginGuard(allowedOrigins: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }

    const origin = req.get('origin');
    const secFetchSite = req.get('sec-fetch-site');

    if (secFetchSite === 'cross-site' || (origin && !isOriginAllowed(origin, req, allowedOrigins))) {
      res.status(403).json({
        error: {
          code: 'ORIGIN_REJECTED',
          message: 'Cross-site authentication request rejected',
        },
      });
      return;
    }

    next();
  };
}
