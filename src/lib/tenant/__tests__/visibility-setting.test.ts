/**
 * Publishing an organisation is an owner's decision, confirmed, and nothing
 * but the setting changes.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({
  access: null as { orgSlug: string; role: string } | null,
  written: [] as { visibility: string; orgId?: string }[],
}));

vi.mock('next/cache', () => ({ revalidatePath: () => {} }));
vi.mock('@/lib/auth/access', () => ({
  getOrgAccess: async (slug: string) => (state.access?.orgSlug === slug ? state.access : null),
}));
vi.mock('@/lib/db/client', () => ({
  db: {
    update: () => ({
      set: (v: { visibility: string }) => ({
        where: async () => {
          state.written.push({ visibility: v.visibility, orgId: state.access?.orgSlug });
        },
      }),
    }),
  },
}));

import { setVisibility } from '../../../app/o/[slug]/visibility-actions';

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

beforeEach(() => {
  state.access = { orgSlug: 'beispiel', role: 'owner' };
  state.written = [];
});

describe('setVisibility', () => {
  it('an owner publishes, with the box ticked', async () => {
    const r = await setVisibility(
      {},
      form({ orgSlug: 'beispiel', visibility: 'public', confirm: 'on' }),
    );
    expect(r.saved).toBe('public');
    expect(state.written).toEqual([{ visibility: 'public', orgId: 'beispiel' }]);
  });

  it('publishing without the box is refused and writes nothing', async () => {
    const r = await setVisibility({}, form({ orgSlug: 'beispiel', visibility: 'public' }));
    expect(r.error).toBeTruthy();
    expect(state.written).toEqual([]);
  });

  it('going private needs no box', async () => {
    const r = await setVisibility({}, form({ orgSlug: 'beispiel', visibility: 'private' }));
    expect(r.saved).toBe('private');
  });

  it('an admin or member is refused', async () => {
    for (const role of ['admin', 'member']) {
      state.access = { orgSlug: 'beispiel', role };
      const r = await setVisibility({}, form({ orgSlug: 'beispiel', visibility: 'private' }));
      expect(r.error, role).toBeTruthy();
    }
    expect(state.written).toEqual([]);
  });

  it('a non-member, or another organisation in the form, is refused', async () => {
    const r = await setVisibility({}, form({ orgSlug: 'andere', visibility: 'private' }));
    expect(r.error).toBeTruthy();
    expect(state.written).toEqual([]);
  });

  it('an unknown setting is refused', async () => {
    const r = await setVisibility(
      {},
      form({ orgSlug: 'beispiel', visibility: 'open', confirm: 'on' }),
    );
    expect(r.error).toBeTruthy();
    expect(state.written).toEqual([]);
  });
});
