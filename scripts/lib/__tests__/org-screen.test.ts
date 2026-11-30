/**
 * The screen decides which foundations a person reads about for an
 * organisation, so its three exits are worth pinning: no keyword, a keyword
 * but not a funder, and a candidate with the reason it matched.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { screenRegister } from '../org-screen';
import {
  themeSchema,
  themeVocabulary,
  themeVocabularySchema,
} from '../../../src/lib/schemas/theme';

const themes = themeVocabulary(
  [
    { id: 'medien', label: 'Medien', core: true, keywords: ['medienkompetenz', 'journalis'] },
    { id: 'demokratie', label: 'Demokratie', keywords: ['demokratie'] },
    {
      id: 'digitale-bildung',
      label: 'Digitale Bildung',
      compounds: [[['bildung'], ['informatik', 'software']]],
    },
  ].map((t) => themeSchema.parse(t)),
);
const screen = (entries: Parameters<typeof screenRegister>[0]) =>
  screenRegister(entries, 'beispiel', themes);

const entry = (name: string, purpose?: string) => ({
  name,
  uid: 'CHE-000.000.000',
  city: 'Bern',
  purpose,
});

describe('screenRegister', () => {
  it('keeps a funder whose purpose names a core theme, with the keyword that matched', () => {
    const report = screen([
      entry('A', 'Die Stiftung bezweckt die Förderung der Medienkompetenz von Jugendlichen.'),
    ]);
    expect(report.candidates).toHaveLength(1);
    expect(report.candidates[0].tier).toBe('core');
    expect(report.candidates[0].matches).toEqual({ medien: ['medienkompetenz'] });
  });

  it('marks a match on an adjacent theme only as adjacent, and sorts core first', () => {
    const report = screen([
      entry('B', 'Die Stiftung unterstützt Projekte zur Stärkung der Demokratie in der Schweiz.'),
      entry('A', 'Die Stiftung fördert unabhängigen Journalismus mit Beiträgen an Redaktionen.'),
    ]);
    expect(report.candidates.map((c) => [c.name, c.tier])).toEqual([
      ['A', 'core'],
      ['B', 'adjacent'],
    ]);
    expect(report.byTier).toEqual({ core: 1, adjacent: 1 });
  });

  it('drops a foundation that runs something itself and gives no money', () => {
    const report = screen([
      entry('C', 'Die Stiftung betreibt und unterhält ein Museum für Journalismus in Bern.'),
    ]);
    expect(report.candidates).toHaveLength(0);
    expect(report.notAFunder).toBe(1);
  });

  it('counts a purpose without any keyword as no match, and skips entries with no purpose', () => {
    const report = screen([
      entry('D', 'Die Stiftung fördert die Erforschung seltener Krankheiten.'),
      entry('E'),
    ]);
    expect(report.total).toBe(2);
    expect(report.withPurpose).toBe(1);
    expect(report.noThemeMatch).toBe(1);
    expect(report.candidates).toHaveLength(0);
  });
});

describe('compound rules', () => {
  it('assign a theme only when every group has a hit, and report which words did', () => {
    const report = screen([
      entry('F', 'Die Stiftung fördert Bildung in Informatik für Jugendliche mit Beiträgen.'),
      entry('G', 'Die Stiftung fördert Bildung für Jugendliche mit Beiträgen.'),
    ]);
    expect(report.candidates.map((c) => c.name)).toEqual(['F']);
    expect(report.candidates[0].matches).toEqual({ 'digitale-bildung': ['bildung + informatik'] });
  });
});

describe('org-context theme vocabularies', () => {
  it('every organisation’s themes.json parses and has keywords to screen with', () => {
    const orgs = readdirSync('org-context').filter((d) =>
      existsSync(`org-context/${d}/themes.json`),
    );
    expect(orgs.length).toBeGreaterThan(1);
    for (const org of orgs) {
      const parsed = themeVocabularySchema.parse(
        JSON.parse(readFileSync(`org-context/${org}/themes.json`, 'utf-8')),
      );
      expect(
        parsed.themes.some((t) => t.keywords.length > 0),
        org,
      ).toBe(true);
    }
  });
});
