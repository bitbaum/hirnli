/**
 * The public programme register: what a row must carry, and how it stands for
 * one organisation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { programmeSchema, programmeSeedFileSchema, type Programme } from '@/lib/schemas/programme';
import { themeVocabulary } from '@/lib/schemas/theme';
import { legalStanding } from '../legal-standing';
import { compareProgrammes, programmeFit } from '../programme-fit';
import { doorsFor } from '../raise-doors';
import { pageText } from '../../../../scripts/programme-verify';

const seed = programmeSeedFileSchema.parse(
  JSON.parse(readFileSync('data/programmes/seed-2026-12-01.json', 'utf-8')),
);

const fact = (value: string) => ({
  value,
  sourceUrl: 'https://example.invalid/programm',
  readAt: '2026-12-01',
  quote: value,
});

const base: Programme = {
  id: 'beispiel-programm',
  name: 'Beispielprogramm Sprachförderung',
  operator: 'Beispielamt',
  level: 'cantonal',
  area: 'Kanton Beispiel',
  url: 'https://example.invalid/programm',
  funds: fact('Projekte der Sprachförderung für Erwachsene'),
  whoMayApply: {
    ...fact('Gemeinnützige Organisationen'),
    value: { stated: 'Gemeinnützige Organisationen', legalEntity: 'required' },
  },
  instrument: 'grant',
  amount: fact('Höchstens CHF 10’000'),
  notSourced: { ownContribution: 'nicht genannt', deadlines: 'nicht genannt' },
};

describe('a programme row', () => {
  it('every fact carries its page, its date and the sentence it rests on', () => {
    for (const p of seed.programmes) {
      for (const f of ['funds', 'whoMayApply', 'amount', 'ownContribution', 'deadlines'] as const) {
        const v = p[f];
        if (!v) continue;
        expect(v.sourceUrl, `${p.id}.${f}`).toMatch(/^https:\/\//);
        expect(v.readAt, `${p.id}.${f}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(v.quote?.length ?? 0, `${p.id}.${f}`).toBeGreaterThan(10);
      }
    }
  });

  it('a missing fact must say why, and a stated one must not also be missing', () => {
    const withoutAmount = { ...base, amount: undefined };
    expect(programmeSchema.safeParse(withoutAmount).success).toBe(false);
    expect(
      programmeSchema.safeParse({
        ...withoutAmount,
        notSourced: { ...base.notSourced, amount: 'nicht genannt' },
      }).success,
    ).toBe(true);
    expect(
      programmeSchema.safeParse({
        ...base,
        notSourced: { ...base.notSourced, amount: 'nicht genannt' },
      }).success,
    ).toBe(false);
  });

  it('the seed lists what it looked for and left out, with the reason', () => {
    expect(seed.dropped.length).toBeGreaterThan(0);
    for (const d of seed.dropped) expect(d.reason.length).toBeGreaterThan(10);
  });

  it('ids are unique', () => {
    const ids = seed.programmes.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('how a programme stands for an organisation', () => {
  const vocab = themeVocabulary([
    {
      id: 'sprache',
      label: 'Sprache',
      kind: 'topic',
      core: true,
      keywords: ['sprachförderung'],
      compounds: [],
    },
  ]);

  it('hits the organisation’s themes by its own keywords, in the programme’s own words', () => {
    expect(programmeFit(base, vocab, legalStanding({})).themes).toEqual(['sprache']);
    const other = { ...base, name: 'Anderes', funds: fact('Sport und Bewegung') };
    expect(programmeFit(other, vocab, legalStanding({})).themes).toEqual([]);
  });

  it('is closed to an organisation without a legal entity only when the page asks for one', () => {
    const none = legalStanding({ hasLegalEntity: false });
    expect(programmeFit(base, vocab, none).closedWithoutEntity).toBe(true);
    expect(programmeFit(base, vocab, legalStanding({})).closedWithoutEntity).toBe(false);
    const open = {
      ...base,
      whoMayApply: {
        ...base.whoMayApply!,
        value: { stated: 'Alle', legalEntity: 'not-required' as const },
      },
    };
    expect(programmeFit(open, vocab, none).closedWithoutEntity).toBe(false);
  });

  it('lists open programmes first, then those that touch more themes', () => {
    const none = legalStanding({ hasLegalEntity: false });
    const closed = { programme: base, fit: programmeFit(base, vocab, none) };
    const openNoTheme = {
      programme: {
        ...base,
        id: 'b',
        name: 'B',
        funds: fact('Sport'),
        whoMayApply: undefined,
        notSourced: { ...base.notSourced, whoMayApply: 'nicht genannt' },
      },
      fit: { themes: [], closedWithoutEntity: false },
    };
    expect([closed, openNoTheme].sort(compareProgrammes)[0]).toBe(openNoTheme);
  });

  it('a grant Vorhaben points to the programmes as well as the foundations', () => {
    const [door] = doorsFor({ instruments: ['grant'] }, legalStanding({}));
    expect(door.alsoPath?.path).toBe('/fundraising/programme');
  });
});

describe('the re-check script reads pages as a reader does', () => {
  it('strips tags and normalises spaces and apostrophes', () => {
    expect(pageText('<p>Höchstens&nbsp;50&#39;000 <b>Franken</b>.</p>')).toBe(
      " Höchstens 50'000 Franken . ",
    );
  });
});

describe('the programmes load with the deploy', () => {
  const sql = readFileSync('src/lib/db/migrations/0024_programmes_seed.sql', 'utf-8');
  const rows = [
    ...sql.matchAll(/\('([a-z0-9-]+)', '((?:[^']|'')*)', \$prog\$([\s\S]*?)\$prog\$::jsonb\)/g),
  ].map((m) => ({ id: m[1], name: m[2].replace(/''/g, "'"), data: JSON.parse(m[3]) }));

  it('the migration holds exactly the rows of the sourced data file', () => {
    expect(rows.map((r) => r.id)).toEqual(seed.programmes.map((p) => p.id));
    for (const [i, p] of seed.programmes.entries()) {
      expect(rows[i].name).toBe(p.name);
      expect(programmeSchema.parse(rows[i].data)).toEqual(p);
    }
  });

  it('never overwrites a row a later reading has updated', () => {
    expect(sql).toMatch(/ON CONFLICT \("id"\) DO NOTHING;/);
    expect(sql).not.toMatch(/DO UPDATE/);
  });
});
