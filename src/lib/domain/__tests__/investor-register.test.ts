/**
 * The investor register's promises, pinned:
 *   - a fact cannot be stored without where and when it was read;
 *   - a field is sourced or explained, never silently empty;
 *   - "unknown" never counts as a match;
 *   - the memo repeats only what is recorded, and nothing in it sends.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  investorSchema,
  investorSeedFileSchema,
  raiseProfileSchema,
  type Investor,
  type RaiseProfile,
} from '@/lib/schemas/investor';
import { compareFit, computeInvestorFit, daysSince } from '../investor-fit';
import { composeInvestorMemo } from '../investor-memo';

const READ = { sourceUrl: 'https://fund.example/about', readAt: '2026-11-29' };

const base = {
  id: 'beispiel-fonds',
  name: 'Beispiel Fonds',
  website: { value: 'https://fund.example/', ...READ },
  kind: { value: 'venture-capital', ...READ },
  stages: { value: ['pre-seed', 'seed'], ...READ },
  sectors: { value: { stated: 'software and AI', tags: ['software', 'ai'] }, ...READ },
  checkSize: { value: { currency: 'CHF', min: 200_000, max: 1_000_000 }, ...READ },
  geography: { value: { stated: 'Swiss startups', regions: ['switzerland'] }, ...READ },
  hq: { value: 'Zürich', ...READ },
  recentDeals: [{ company: 'Alpha', round: 'seed', role: 'led', ...READ }],
  notSourced: { pitchUrl: 'No pitch page found.' },
};

const investor = (patch: Record<string, unknown> = {}): Investor =>
  investorSchema.parse({ ...base, ...patch });

const profile = (patch: Partial<RaiseProfile> = {}): RaiseProfile =>
  raiseProfileSchema.parse({
    summary: 'Ein Werkzeug.',
    stage: 'pre-seed',
    sectors: ['ai', 'media'],
    region: 'switzerland',
    amount: { currency: 'CHF', min: 300_000, max: 500_000 },
    built: [{ text: 'Artikelanalyse', url: 'https://example.org/' }],
    notYet: ['Bezahltes Angebot'],
    ...patch,
  });

describe('investorSchema', () => {
  it('accepts a row whose every field is sourced or explained', () => {
    expect(investorSchema.safeParse(base).success).toBe(true);
  });

  it('refuses a fact without a source', () => {
    const bare = { ...base, hq: { value: 'Zürich' } };
    expect(investorSchema.safeParse(bare).success).toBe(false);
  });

  it('refuses a field that is neither sourced nor explained', () => {
    const { checkSize: _dropped, ...silent } = base;
    const result = investorSchema.safeParse(silent);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain('checkSize is missing');
  });

  it('refuses a field that is both sourced and explained', () => {
    const both = { ...base, notSourced: { ...base.notSourced, hq: 'unknown' } };
    expect(investorSchema.safeParse(both).success).toBe(false);
  });

  it('has no room for a person', () => {
    expect(investorSchema.safeParse({ ...base, contactEmail: 'a@fund.example' }).success).toBe(
      false,
    );
    expect(investorSchema.safeParse({ ...base, partners: ['A. Person'] }).success).toBe(false);
  });
});

describe('computeInvestorFit', () => {
  it('matches all four when everything is known and agrees', () => {
    const fit = computeInvestorFit(investor(), profile());
    expect(fit.dimensions.map((d) => d.answer)).toEqual(['match', 'match', 'match', 'match']);
  });

  it('answers unknown, not match, when the investor has no sourced value', () => {
    const { checkSize: _c, geography: _g, ...rest } = base;
    const fit = computeInvestorFit(
      investorSchema.parse({
        ...rest,
        notSourced: { pitchUrl: 'x', checkSize: 'not published', geography: 'not stated' },
      }),
      profile(),
    );
    expect(fit.matches).toBe(2);
    expect(fit.unknowns).toBe(2);
    expect(fit.mismatches).toBe(0);
  });

  it('answers unknown when the seeker has not said, and gives the seeker’s reason', () => {
    const fit = computeInvestorFit(
      investor(),
      profile({ stage: undefined, notStated: { stage: 'Nicht festgelegt.' } }),
    );
    const stage = fit.dimensions.find((d) => d.id === 'stage')!;
    expect(stage.answer).toBe('unknown');
    expect(stage.reason).toContain('Nicht festgelegt.');
  });

  it('reports a mismatch on stage, sector and geography', () => {
    const fit = computeInvestorFit(
      investor({
        stages: { value: ['growth'], ...READ },
        sectors: { value: { stated: 'health', tags: ['health'] }, ...READ },
        geography: { value: { stated: 'US only', regions: ['north-america'] }, ...READ },
      }),
      profile(),
    );
    expect(fit.mismatches).toBe(3);
  });

  it('lets a Europe-wide or global investor cover a Swiss seeker', () => {
    for (const regions of [['europe'], ['global']]) {
      const fit = computeInvestorFit(
        investor({ geography: { value: { stated: 'x', regions }, ...READ } }),
        profile(),
      );
      expect(fit.dimensions.find((d) => d.id === 'geography')!.answer).toBe('match');
    }
  });

  it('does not compare amounts in different currencies', () => {
    const fit = computeInvestorFit(
      investor({ checkSize: { value: { currency: 'USD', min: 1, max: 2 }, ...READ } }),
      profile(),
    );
    expect(fit.dimensions.find((d) => d.id === 'checkSize')!.answer).toBe('unknown');
  });

  it('ranks a known mismatch below an investor about whom nothing is known', () => {
    const mismatch = { dimensions: [], matches: 3, mismatches: 1, unknowns: 0 };
    const unknown = { dimensions: [], matches: 0, mismatches: 0, unknowns: 4 };
    expect(compareFit(unknown, mismatch)).toBeLessThan(0);
  });

  it('counts days between a read date and today', () => {
    expect(daysSince('2026-11-29', '2026-12-14')).toBe(15);
  });
});

describe('composeInvestorMemo', () => {
  const seeker = { name: 'Beispiel', website: 'https://example.org/' };

  it('argues only from confirmed matches and prints the not-yet list', () => {
    const memo = composeInvestorMemo(
      seeker,
      profile({ amount: undefined, notStated: { amount: 'Nicht festgelegt.' } }),
      investor({ stages: { value: ['growth'], ...READ } }),
      '2026-11-29',
    );
    const why = memo.sections.find((s) => s.heading.startsWith('Warum'))!;
    expect(why.lines.map((l) => l.text).join(' ')).not.toContain('Phase');
    expect(why.lines.every((l) => l.url)).toBe(true);
    expect(memo.sections.some((s) => s.heading === 'Was noch nicht gebaut ist')).toBe(true);
    expect(memo.open.join(' ')).toContain('Phase passt nicht');
    expect(memo.open.join(' ')).toContain('Gesuchter Betrag nicht angegeben');
    expect(memo.open.join(' ')).toContain('Kein öffentlicher Weg');
  });

  it('gives every deal line the page it was read on', () => {
    const memo = composeInvestorMemo(seeker, profile(), investor(), '2026-11-29');
    const deals = memo.sections.find((s) => s.heading.startsWith('Belegte'))!;
    expect(deals.lines[0].url).toBe(READ.sourceUrl);
  });
});

describe('curated files in the repository', () => {
  const dir = 'data/investors';
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

  it('every investor list parses, with unique ids', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const parsed = investorSeedFileSchema.parse(
        JSON.parse(readFileSync(join(dir, file), 'utf-8')),
      );
      const ids = parsed.investors.map((i) => i.id);
      expect(new Set(ids).size, file).toBe(ids.length);
    }
  });

  it('holds no email address or phone number', () => {
    for (const file of files) {
      const text = readFileSync(join(dir, file), 'utf-8');
      expect(text, file).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
      expect(text, file).not.toMatch(/\+\d{2}[\d\s]{7,}/);
    }
  });

  it('the BiasLens raise profile parses and claims no amount, stage or company', () => {
    const p = raiseProfileSchema.parse(
      JSON.parse(readFileSync('org-context/biaslens/raise-profile.json', 'utf-8')),
    );
    expect(p.amount).toBeUndefined();
    expect(p.stage).toBeUndefined();
    expect(p.legalEntity).toBeUndefined();
    expect(Object.keys(p.notStated).sort()).toEqual(['amount', 'legalEntity', 'region', 'stage']);
  });
});

describe('nothing on the investor side sends or publishes', () => {
  const FILES = [
    'src/lib/domain/investor-fit.ts',
    'src/lib/domain/investor-memo.ts',
    'src/lib/db/investors-repo.ts',
    'src/app/o/[slug]/fundraising/investoren/page.tsx',
    'src/app/o/[slug]/fundraising/investoren/[investor]/page.tsx',
    'scripts/investor-import.ts',
  ];

  it('imports no mail, share-token or fetch code', () => {
    for (const file of FILES) {
      const src = readFileSync(file, 'utf-8');
      expect(src, file).not.toMatch(/mail-kit|resend|share-token|fetch\(/i);
    }
  });
});
