/**
 * Host routing, and the outer door of the workspace. Not authorisation.
 *
 * This file used to be the gate in front of the tools: one shared HTTP Basic
 * password for `/fundraising/**` and nine `/api` prefixes, or no gate at all
 * with INTERNAL_AUTH=off. It could not know who was calling or which
 * organisation they belonged to (the Edge runtime cannot read the database),
 * so the one password opened every organisation's data.
 *
 * Authorisation happens where the organisation and the person are both known:
 * `requireOrgPage()` as the first statement of every page under `/o/<slug>/`
 * and `requireOrgApi()` at the top of every data handler
 * (src/lib/auth/require.ts). Two tests hold every page and every data route to
 * that. INTERNAL_PASSWORD and INTERNAL_AUTH are no longer read.
 *
 * What this file does:
 *   - the platform host's `/` goes to the product page;
 *   - a request for a workspace page that carries no session cookie is sent to
 *     sign in, before anything is rendered. A cookie being PRESENT proves
 *     nothing: this runtime cannot read the database, so it cannot tell a
 *     session from a made-up value, nor a member from a stranger. It only
 *     keeps a request that could never pass from reaching the pages at all;
 *     who may see what is still decided by `requireOrgPage()`. It is here
 *     because from 2026-11-30 to 2026-12-28 the only check was in the
 *     workspace's layout, which does not stop its pages, and their content
 *     went out to signed-out visitors inside the redirect;
 *   - every request carries the host and path it was made to, for the code
 *     that resolves the organisation from them.
 *
 * `/api/cron/**` stays outside the matcher and carries its own bearer secret.
 */

import { NextRequest, NextResponse } from 'next/server';
import { safeNextPath } from '@/lib/auth/next-path';
import { hasSessionCookie, isWorkspacePage, SIGN_IN_PATH } from '@/lib/auth/session-cookie';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import {
  isPlatformHost,
  normalizeHost,
  TENANT_HOST_HEADER,
  TENANT_PATH_HEADER,
} from '@/lib/tenant/registry';

/**
 * Carry the resolved tenant on the request.
 *
 * This is the seam the whole migration hangs on: `getCurrentOrgId()` reads this
 * header, and every page, route handler, composer and PDF now gets its
 * organisation from there rather than from a compile-time constant.
 */
function withTenantHeader(request: NextRequest, host: string): NextResponse {
  const headers = new Headers(request.headers);
  headers.set(TENANT_HOST_HEADER, host);
  // Path and query, so a guard can send someone back to the page they asked
  // for. Set from the request rather than trusted from the client: an inbound
  // header of the same name is overwritten here.
  headers.set(TENANT_PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host');

  // ── The workspace's outer door ───────────────────────────────────────────
  // No session cookie, no rendering: the same redirect `requireOrgPage()` would
  // answer with, given before a page starts. Presence only (see the top of
  // this file); a request WITH a cookie goes on and is checked properly there.
  if (isWorkspacePage(pathname) && !hasSessionCookie((name) => request.cookies.get(name)?.value)) {
    const url = request.nextUrl.clone();
    const next = safeNextPath(pathname + request.nextUrl.search, '/start');
    url.pathname = SIGN_IN_PATH;
    url.search = `?next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(url, 307);
  }

  // ── Host routing ─────────────────────────────────────────────────────────
  // The platform host serves the product, not a tenant. Its root would
  // otherwise render Revamp-IT's showcase — the exact conflation
  // docs/HIRNLI-REPLATFORM-PLAN.md §2 exists to end.
  //
  // REDIRECT, not rewrite, and the reason is deployment-shaped rather than
  // aesthetic. `request.nextUrl` carries the PUBLIC origin
  // (https://hirnli.orangecat.ch, from Caddy's X-Forwarded-Proto), while the
  // Next server's own origin is http://localhost:4012. Those differ, so Next
  // treats a rewrite to that URL as an EXTERNAL proxy target and dials it
  // literally — TLS against a plain-HTTP port:
  //
  //   Failed to proxy https://localhost:4012/plattform
  //   Error: write EPROTO ... tls_validate_record_header:wrong version number
  //
  // which took the platform host to a hard 500. A same-origin rewrite only
  // works where the public origin IS the server's origin (Vercel); behind a
  // reverse proxy it is a cross-origin fetch wearing a rewrite's clothes.
  //
  // The redirect keeps the host — only the path becomes visible — and stays
  // correct under any proxy. When the platform home moves to `/` inside the
  // (platform) route group, this branch disappears rather than becoming a
  // rewrite again.
  if (isPlatformHost(host) && pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = PLATFORM_BRAND.marketingPath;
    return NextResponse.redirect(url, 308);
  }

  // Forward the host, do not resolve it. Which tenant owns a host is a row in
  // `org_domains`, and this runtime cannot read the database.
  const tenantHost = normalizeHost(host);

  return withTenantHeader(request, tenantHost);
}

export const config = {
  // Runs on everything except Next internals, static assets and /api/cron
  // (cron routes carry their own Bearer auth via CRON_SECRET and must not be
  // touched here). It runs on every other path because every request needs
  // its host and path forwarded; who may do what is decided in the handlers.
  //
  // The workspace is matched a second time, with no exception for a path that
  // ends like an image. A workspace address whose last part is chosen by the
  // caller (`/o/<slug>/…/<id>`) would otherwise skip this file when that part
  // ends in `.png`: past the outer door, and with the path header, which the
  // guard reads, left for the caller to set.
  matcher: [
    '/((?!_next/static|_next/image|api/cron|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$).*)',
    '/o/:path*',
  ],
};
