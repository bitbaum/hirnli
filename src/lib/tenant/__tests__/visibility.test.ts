/**
 * A private organisation is not shown.
 *
 * The three inputs of tenant resolution are faked: the host, the path, and
 * what the database says about the host. What is held here is the decision
 * in docs/PRODUCT.md, "Private unless published":
 *
 *   - a private organisation's host serves no pages (it answers like a host
 *     nobody registered);
 *   - its share links still resolve, because it still sends applications;
 *   - its workspace resolves by the URL, whatever its visibility;
 *   - an unreadable visibility is private.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

const state = vi.hoisted(() => ({
  host: 'beispiel.example' as string | null,
  path: '/',
  hostRow: null as { orgId: string; visibility: unknown } | null,
  profileRow: null as { orgId: string } | null,
  redirectedTo: '',
}));

vi.mock('react', async (orig) => ({
  ...(await orig<typeof import('react')>()),
  // Per-request memoisation would carry one test's answer into the next.
  cache: <T>(fn: T) => fn,
}));
vi.mock('next/headers', () => ({
  headers: async () => ({
    get: (name: string) =>
      name === 'x-tenant-host' ? state.host : name === 'x-request-path' ? state.path : null,
  }),
}));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    state.redirectedTo = to;
    throw new Error('redirect');
  },
}));
vi.mock('@/lib/db/client', () => ({
  db: {
    select: () => ({
      from: () => ({
        // The host lookup joins the profile for its visibility.
        innerJoin: () => ({
          where: () => ({ limit: async () => (state.hostRow ? [state.hostRow] : []) }),
        }),
        // The workspace lookup reads the profile alone.
        where: () => ({ limit: async () => (state.profileRow ? [state.profileRow] : []) }),
      }),
    }),
  },
}));

import { TENANT_HOST_HEADER, TENANT_PATH_HEADER } from '../registry';
import { getCurrentOrgId, getHostOrgIdAnyVisibility } from '../resolve';
import { parseVisibility } from '../visibility';

beforeEach(() => {
  state.host = 'beispiel.example';
  state.path = '/';
  state.hostRow = { orgId: 'beispiel', visibility: 'public' };
  state.profileRow = null;
  state.redirectedTo = '';
});

describe('visibility', () => {
  it('the fakes use the real header names', () => {
    expect(TENANT_HOST_HEADER).toBe('x-tenant-host');
    expect(TENANT_PATH_HEADER).toBe('x-request-path');
  });

  it('a public organisation’s host resolves to it', async () => {
    expect(await getCurrentOrgId()).toBe('beispiel');
  });

  it('a private organisation’s host serves the product page, like an unknown host', async () => {
    state.hostRow = { orgId: 'beispiel', visibility: 'private' };
    await expect(getCurrentOrgId()).rejects.toThrow('redirect');
    expect(state.redirectedTo).toBe('/plattform');
  });

  it('a share link on a private organisation’s host still resolves', async () => {
    state.hostRow = { orgId: 'beispiel', visibility: 'private' };
    state.path = '/gesuch/share/abc123';
    expect(await getCurrentOrgId()).toBe('beispiel');
  });

  it('no other path on a private host does', async () => {
    state.hostRow = { orgId: 'beispiel', visibility: 'private' };
    for (const path of ['/finanzen', '/gesuch', '/gesuch/sharex', '/wirkung?x=/gesuch/share/']) {
      state.path = path;
      await expect(getCurrentOrgId(), path).rejects.toThrow('redirect');
    }
  });

  it('the workspace resolves by its URL whatever the visibility', async () => {
    state.host = 'plattform.example';
    state.hostRow = null;
    state.path = '/o/beispiel/fundraising';
    state.profileRow = { orgId: 'beispiel' };
    expect(await getCurrentOrgId()).toBe('beispiel');
  });

  it('old tool links can still find a private organisation to send them on', async () => {
    state.hostRow = { orgId: 'beispiel', visibility: 'private' };
    expect(await getHostOrgIdAnyVisibility()).toBe('beispiel');
  });

  it('an unreadable visibility is private', () => {
    expect(parseVisibility('public')).toBe('public');
    for (const v of [null, undefined, '', 'PUBLIC', 'open', 1]) {
      expect(parseVisibility(v)).toBe('private');
    }
  });
});

describe('the migration', () => {
  const sql = readFileSync('src/lib/db/migrations/0021_org_visibility.sql', 'utf-8');

  it('makes new organisations private and keeps the earlier ones as they were', () => {
    expect(sql).toMatch(/SET DEFAULT 'private'/);
    expect(sql).toMatch(/SET "visibility" = 'public' WHERE "visibility" IS NULL/);
  });

  it('deletes nothing', () => {
    expect(sql).not.toMatch(/\b(DELETE|DROP TABLE|TRUNCATE)\b/i);
  });
});
