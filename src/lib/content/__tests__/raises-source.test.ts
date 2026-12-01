/**
 * The check every application write runs on a raise id.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ block: null as unknown, askedFor: '' as string | undefined }));

vi.mock('../org-content', () => ({
  getOrgContent: async (
    _key: string,
    schema: { parse: (v: unknown) => unknown },
    opts: { orgId?: string },
  ) => {
    state.askedFor = opts.orgId;
    return state.block === null ? null : schema.parse(state.block);
  },
}));

import { rejectUnknownRaise } from '../raises-source';

const raise = {
  id: 'hoerlabor',
  title: 'Das Hörlabor',
  purpose: 'Aufnahmen vieler Zürcher Stimmen für Lernende.',
  amount: { currency: 'CHF', value: 40000 },
  instruments: ['grant'],
  status: 'open',
  createdAt: '2026-12-01',
};

beforeEach(() => {
  state.block = { raises: [raise] };
  state.askedFor = '';
});

describe('rejectUnknownRaise', () => {
  it('lets no raise through without asking', async () => {
    expect(await rejectUnknownRaise(null, 'beispiel')).toBeNull();
    expect(await rejectUnknownRaise(undefined, 'beispiel')).toBeNull();
    expect(state.askedFor).toBe('');
  });

  it('accepts a Vorhaben of this organisation, read for this organisation', async () => {
    expect(await rejectUnknownRaise('hoerlabor', 'beispiel')).toBeNull();
    expect(state.askedFor).toBe('beispiel');
  });

  it('answers 422 for an id this organisation does not have', async () => {
    const res = await rejectUnknownRaise('fremdes-vorhaben', 'beispiel');
    expect(res?.status).toBe(422);
  });

  it('answers 422 when the organisation has no Vorhaben at all', async () => {
    state.block = null;
    expect((await rejectUnknownRaise('hoerlabor', 'beispiel'))?.status).toBe(422);
  });
});
