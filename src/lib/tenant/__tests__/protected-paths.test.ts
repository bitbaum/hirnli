/**
 * The middleware routes hosts; it does not authorise.
 *
 * It used to hold the one shared password in front of the tools. That gate is
 * gone on purpose: authorisation happens where the person and the organisation
 * are both known (src/lib/auth/require.ts), and
 * src/lib/auth/__tests__/every-data-route-is-gated.test.ts holds every data
 * route to it. These tests pin that the old gate cannot quietly come back as a
 * second, weaker way in, and that host routing still behaves.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const middlewareSource = readFileSync(join(process.cwd(), 'src/middleware.ts'), 'utf-8');
/** The code without its comments, which describe the gate that was removed. */
const middlewareCode = middlewareSource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

describe('the middleware', () => {
  it('reads no shared password and no public-mode switch', () => {
    expect(middlewareCode).not.toMatch(/INTERNAL_PASSWORD|INTERNAL_AUTH/);
    expect(middlewareCode).not.toMatch(/authorization|WWW-Authenticate|Basic /i);
  });

  it('forwards the host and path on every request it passes', () => {
    expect(middlewareCode).toMatch(/TENANT_HOST_HEADER/);
    expect(middlewareCode).toMatch(/TENANT_PATH_HEADER/);
  });

  it('cron routes stay out of the matcher (they carry their own Bearer auth)', () => {
    expect(middlewareSource).toContain('api/cron');
  });

  it('the platform root redirects rather than rewrites', () => {
    // Not a style preference — a rewrite here 500s in production. nextUrl
    // carries the public origin (https://hirnli.orangecat.ch) while the server
    // listens on http://localhost:4012, so Next treats the rewrite as an
    // external proxy and speaks TLS to a plain-HTTP port. Redirect is the only
    // form that survives a reverse proxy. Reverting this to rewrite() takes
    // the platform host down.
    expect(middlewareSource).toMatch(/NextResponse\.redirect\(url, 308\)/);
    expect(middlewareSource).not.toMatch(/NextResponse\.rewrite/);
  });

  it('the redirect changes only the path, never the host', () => {
    // Cloning nextUrl and setting pathname keeps scheme+host intact. Building
    // a fresh URL from a literal would send hirnli.* traffic elsewhere.
    expect(middlewareSource).toMatch(/const url = request\.nextUrl\.clone\(\)/);
    expect(middlewareSource).toMatch(/url\.pathname = PLATFORM_BRAND\.marketingPath/);
  });
});
