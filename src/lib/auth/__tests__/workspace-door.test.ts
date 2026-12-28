/**
 * The workspace's outer door, in the middleware.
 *
 * A request for a workspace page with no session cookie is sent to sign in
 * before anything is rendered. That is all it does: a cookie being present is
 * not authorisation, and a request that has one goes on to the page, where
 * `requireOrgPage()` asks properly (every-workspace-page-is-gated.test.ts).
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { config, middleware } from '@/middleware';
import { SESSION_COOKIE_NAMES, isWorkspacePage } from '../session-cookie';

const HOST = 'hirnli.example';

function ask(path: string, cookie?: string) {
  const headers = new Headers({ host: HOST });
  if (cookie) headers.set('cookie', cookie);
  return middleware(new NextRequest(`https://${HOST}${path}`, { headers }));
}

/** Where a response sends the caller, as path and query; null when it does not. */
function sentTo(response: Response): string | null {
  const location = response.headers.get('location');
  if (!location) return null;
  const url = new URL(location, `https://${HOST}`);
  return url.pathname + url.search;
}

describe('a workspace page with no session cookie', () => {
  it('is sent to sign in, and back to the page it asked for', () => {
    const response = ask('/o/beispiel/fundraising/stiftungen');
    expect(response.status).toBe(307);
    // The redirect `requireOrgPage()` answers with (src/lib/auth/require.ts).
    expect(sentTo(response)).toBe(
      `/anmelden?next=${encodeURIComponent('/o/beispiel/fundraising/stiftungen')}`,
    );
  });

  it('keeps the query of the page it asked for', () => {
    const response = ask('/o/beispiel/fundraising/investoren?vorhaben=a&x=1');
    expect(sentTo(response)).toBe(
      `/anmelden?next=${encodeURIComponent('/o/beispiel/fundraising/investoren?vorhaben=a&x=1')}`,
    );
  });

  it('is turned away at every depth, whatever the address ends in', () => {
    for (const path of [
      '/o/beispiel',
      '/o/beispiel/seite/team',
      '/o/beispiel/inhalte/story',
      '/o/beispiel/fundraising/stiftungen/eine-stiftung.png',
      '/o/beispiel/apiary',
    ]) {
      expect(ask(path).status, path).toBe(307);
      expect(sentTo(ask(path)), path).toMatch(/^\/anmelden\?next=/);
    }
  });

  it('is turned away when the cookie is there but empty', () => {
    expect(ask('/o/beispiel', `${SESSION_COOKIE_NAMES[0]}=`).status).toBe(307);
    expect(ask('/o/beispiel', 'something-else=1').status).toBe(307);
  });
});

describe('a request the door leaves alone', () => {
  it('goes on to the page when a session cookie came with it, under either name', () => {
    for (const name of SESSION_COOKIE_NAMES) {
      const response = ask('/o/beispiel/fundraising/stiftungen', `${name}=abc.def`);
      expect(sentTo(response), name).toBeNull();
      expect(response.headers.get('x-middleware-next'), name).toBe('1');
    }
  });

  it('leaves the data routes to answer 401 themselves', () => {
    for (const path of ['/o/beispiel/api/foundations', '/o/beispiel/api/applications/7']) {
      expect(isWorkspacePage(path), path).toBe(false);
      expect(sentTo(ask(path)), path).toBeNull();
    }
  });

  it('leaves every address outside the workspace as it was', () => {
    // Sign-in itself among them: the door must not stand in front of it.
    for (const path of ['/anmelden', '/registrieren', '/plattform', '/start', '/team', '/offen']) {
      expect(isWorkspacePage(path), path).toBe(false);
      expect(sentTo(ask(path)), path).toBeNull();
    }
  });
});

describe('what the door relies on', () => {
  it('the cookie names are the ones the account system sets', () => {
    // AccountKit: `cookiePrefix: site.slug`, and `__Secure-` in production.
    const server = readFileSync('src/lib/auth/server.ts', 'utf-8');
    const slug = /\bslug: '([^']+)'/.exec(server)?.[1];
    expect(slug).toBeTruthy();
    expect([...SESSION_COOKIE_NAMES]).toEqual([
      `__Secure-${slug}.session_token`,
      `${slug}.session_token`,
    ]);
  });

  it('the middleware runs on every workspace address', () => {
    // The first pattern skips an address that ends like an image; without the
    // second, `/o/<slug>/…/x.png` would pass the door unseen.
    expect(config.matcher).toContain('/o/:path*');
  });

  it('the middleware says that a cookie is not authorisation', () => {
    const source = readFileSync('src/middleware.ts', 'utf-8');
    expect(source).toMatch(/Not authorisation\./);
    expect(source).toMatch(/A cookie being PRESENT proves\s+\*?\s*nothing/);
  });
});
