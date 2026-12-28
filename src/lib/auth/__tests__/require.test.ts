/**
 * The gate's own rules, with its three inputs faked: which organisation's site
 * the request is on, who is signed in, and whether they are a member.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({
  slug: null as string | null,
  session: null as { user: { id: string } } | null,
  access: null as { userId: string; orgId: string; orgSlug: string; role: string } | null,
  userRole: 'customer',
  redirectedTo: '' as string,
}));

vi.mock('@/lib/tenant/resolve', () => ({
  workspaceSlug: async () => state.slug,
  currentRequestPath: async (fallback: string) => fallback,
}));
vi.mock('../access', () => ({
  getSession: async () => state.session,
  getOrgAccess: async (slug: string) => (state.access?.orgSlug === slug ? state.access : null),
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
      from: () => ({ where: () => ({ limit: async () => [{ role: state.userRole }] }) }),
    }),
  },
}));
vi.mock('@/lib/db/auth-schema', () => ({ user: { id: 'id', role: 'role' } }));

import { NextResponse } from 'next/server';
import {
  limitWrite,
  membersOnly,
  membersOnlyMetadata,
  requireOperator,
  requireOrgApi,
  requireOrgPage,
} from '../require';

const member = { userId: 'u1', orgId: 'org_beispiel', orgSlug: 'beispiel', role: 'member' };

beforeEach(() => {
  state.slug = 'beispiel';
  state.session = { user: { id: 'u1' } };
  state.access = { ...member };
  state.userRole = 'customer';
  state.redirectedTo = '';
});

const status = async (r: unknown) => (r instanceof NextResponse ? r.status : 200);

describe('requireOrgApi', () => {
  it('lets a member of the workspace’s organisation through, scoped by the data id', async () => {
    const caller = await requireOrgApi();
    expect(caller).not.toBeInstanceOf(NextResponse);
    // The id every table is scoped by, not the account system's row id.
    expect((caller as { tenantOrgId: string }).tenantOrgId).toBe('beispiel');
  });

  it('answers 401 when nobody is signed in', async () => {
    state.session = null;
    expect(await status(await requireOrgApi())).toBe(401);
  });

  it('answers 403 to a signed-in member of a different organisation', async () => {
    state.access = { ...member, orgSlug: 'andere', orgId: 'org_andere' };
    expect(await status(await requireOrgApi())).toBe(403);
  });

  it('answers 403 when the role is below what the handler asks for', async () => {
    expect(await status(await requireOrgApi('admin'))).toBe(403);
    state.access = { ...member, role: 'owner' };
    expect(await status(await requireOrgApi('admin'))).toBe(200);
  });

  it('answers 404 outside a workspace URL', async () => {
    state.slug = null;
    expect(await status(await requireOrgApi())).toBe(404);
  });
});

describe('requireOrgPage', () => {
  it('sends a signed-out visitor to sign in, and back', async () => {
    state.session = null;
    await expect(requireOrgPage()).rejects.toThrow('redirect');
    expect(state.redirectedTo).toBe('/anmelden?next=%2Fstart');
  });

  it('sends a member of another organisation to their own', async () => {
    state.access = null;
    await expect(requireOrgPage()).rejects.toThrow('redirect');
    expect(state.redirectedTo).toBe('/start');
  });
});

describe('membersOnly', () => {
  /** A page written for somewhere else; it records that it ran. */
  const ran = { page: 0, metadata: 0 };
  const Page = () => {
    ran.page++;
    return null;
  };
  const metadata = async () => {
    ran.metadata++;
    return { title: 'Beispiel' };
  };

  beforeEach(() => {
    ran.page = 0;
    ran.metadata = 0;
  });

  it('hands a member the page, to be rendered after the check', async () => {
    const element = await membersOnly(Page)();
    expect(element.type).toBe(Page);
    expect(await membersOnlyMetadata(metadata)()).toEqual({ title: 'Beispiel' });
    expect(ran.metadata).toBe(1);
  });

  it('runs neither the page nor its metadata for a signed-out visitor', async () => {
    state.session = null;
    await expect(membersOnly(Page)()).rejects.toThrow('redirect');
    expect(state.redirectedTo).toBe('/anmelden?next=%2Fstart');
    await expect(membersOnlyMetadata(metadata)()).rejects.toThrow('redirect');
    expect(ran).toEqual({ page: 0, metadata: 0 });
  });

  it('runs neither for a member of another organisation', async () => {
    state.access = null;
    await expect(membersOnly(Page)()).rejects.toThrow('redirect');
    expect(state.redirectedTo).toBe('/start');
    await expect(membersOnlyMetadata(metadata)()).rejects.toThrow('redirect');
    expect(ran).toEqual({ page: 0, metadata: 0 });
  });
});

describe('requireOperator', () => {
  it('refuses an ordinary member, even an owner, and admits the operator', async () => {
    const caller = { ...member, role: 'owner', tenantOrgId: 'beispiel' } as never;
    expect((await requireOperator(caller))?.status).toBe(403);
    state.userRole = 'admin';
    expect(await requireOperator(caller)).toBeNull();
  });
});

describe('limitWrite', () => {
  it('allows ordinary use and answers 429 past the limit, per person', async () => {
    const caller = { ...member, userId: 'flood', tenantOrgId: 'beispiel' } as never;
    for (let i = 0; i < 120; i++) expect(limitWrite(caller)).toBeNull();
    expect(limitWrite(caller)?.status).toBe(429);
    const other = { ...member, userId: 'someone-else', tenantOrgId: 'beispiel' } as never;
    expect(limitWrite(other)).toBeNull();
  });
});
