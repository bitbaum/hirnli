/**
 * A raise: what the money is for, how much, and which kind of money.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { raiseSchema, raisesBlockSchema } from '@/lib/schemas/raise';
import { legalStanding } from '../legal-standing';
import { doorsFor, formatAmount, raiseIdFor } from '../raise-doors';

const base = {
  id: 'hoerlabor',
  title: 'Das Hörlabor',
  purpose: 'Aufnahmen vieler Zürcher Stimmen, damit Lernende die nächste besser verstehen.',
  instruments: ['grant' as const],
  status: 'draft' as const,
  createdAt: '2026-12-01',
};

describe('a raise', () => {
  it('has an amount, or says why not; never neither, never both', () => {
    expect(raiseSchema.safeParse(base).success).toBe(false);
    expect(
      raiseSchema.safeParse({ ...base, amount: { currency: 'CHF', value: 40000 } }).success,
    ).toBe(true);
    expect(
      raiseSchema.safeParse({ ...base, amountOpenBecause: 'Offerten stehen aus' }).success,
    ).toBe(true);
    expect(
      raiseSchema.safeParse({
        ...base,
        amount: { currency: 'CHF', value: 40000 },
        amountOpenBecause: 'Offerten stehen aus',
      }).success,
    ).toBe(false);
  });

  it('names at least one kind of money, each once', () => {
    const ok = { ...base, amountOpenBecause: 'noch offen' };
    expect(raiseSchema.safeParse({ ...ok, instruments: [] }).success).toBe(false);
    expect(raiseSchema.safeParse({ ...ok, instruments: ['grant', 'grant'] }).success).toBe(false);
    expect(raiseSchema.safeParse({ ...ok, instruments: ['grant', 'equity'] }).success).toBe(true);
  });

  it('a block refuses two raises with one id', () => {
    const r = { ...base, amountOpenBecause: 'noch offen' };
    expect(raisesBlockSchema.safeParse({ raises: [r, r] }).success).toBe(false);
    expect(raisesBlockSchema.safeParse({ raises: [r, { ...r, id: 'zweites' }] }).success).toBe(
      true,
    );
  });
});

describe('where a raise can go', () => {
  const withEntity = legalStanding({});
  const without = legalStanding({ hasLegalEntity: false });

  it('with a legal entity, grants and shares are open', () => {
    const doors = doorsFor({ instruments: ['grant', 'equity'] }, withEntity);
    expect(doors.map((d) => d.state)).toEqual(['open', 'open']);
    expect(doors.map((d) => d.listPath)).toEqual([
      '/fundraising/stiftungen',
      '/fundraising/investoren',
    ]);
  });

  it('without one, grants are limited and shares are closed', () => {
    const doors = doorsFor({ instruments: ['grant', 'equity'] }, without);
    expect(doors.map((d) => d.state)).toEqual(['limited', 'closed']);
  });

  it('says so when Hirnli has no register for a kind of money', () => {
    for (const standing of [withEntity, without]) {
      const doors = doorsFor({ instruments: ['donation', 'loan'] }, standing);
      expect(doors.map((d) => d.state)).toEqual(['none-yet', 'none-yet']);
      expect(doors.every((d) => d.listPath === null)).toBe(true);
    }
  });
});

describe('helpers', () => {
  it('formats an amount the Swiss way', () => {
    expect(formatAmount({ currency: 'CHF', value: 1200000 })).toBe('CHF 1’200’000');
    expect(formatAmount({ currency: 'CHF', value: 950 })).toBe('CHF 950');
  });

  it('makes an id from a title, spelling umlauts out, unique among the taken', () => {
    expect(raiseIdFor('Das Hörlabor', [])).toBe('das-hoerlabor');
    expect(raiseIdFor('Das Hörlabor', ['das-hoerlabor'])).toBe('das-hoerlabor-2');
    expect(raiseIdFor('!!!', [])).toBe('vorhaben');
  });
});

describe('writing a raise is for members of that organisation', () => {
  const actions = readFileSync('src/app/o/[slug]/fundraising/vorhaben/actions.ts', 'utf-8');

  it('each action checks membership before it reads or writes', () => {
    for (const name of ['createRaise', 'setRaiseStatus']) {
      const body = actions.slice(actions.indexOf(`export async function ${name}`));
      const access = body.indexOf('await getOrgAccess(');
      const write = body.indexOf('await store(');
      expect(access, name).toBeGreaterThan(-1);
      expect(write, name).toBeGreaterThan(access);
    }
  });

  it('writes under the organisation the membership check returned, not the one in the form', () => {
    expect(actions).not.toMatch(/store\(\s*(slug|String\(formData)/);
    expect(actions.match(/store\(access\.orgSlug,/g)?.length).toBe(2);
  });
});
