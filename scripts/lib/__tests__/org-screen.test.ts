/**
 * The screen decides which foundations a person reads about for an
 * organisation, so its three exits are worth pinning: no keyword, a keyword
 * but not a funder, and a candidate with the reason it matched.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { screenRegister, screenRulesSchema, type ScreenRules } from '../org-screen';

const rules: ScreenRules = {
  orgId: 'beispiel',
  basis: 'test',
  themes: [
    { id: 'medien', label: 'Medien', core: true, keywords: ['medienkompetenz', 'journalis'] },
    { id: 'demokratie', label: 'Demokratie', core: false, keywords: ['demokratie'] },
  ],
};

const entry = (name: string, purpose?: string) => ({
  name,
  uid: 'CHE-000.000.000',
  city: 'Bern',
  purpose,
});

describe('screenRegister', () => {
  it('keeps a funder whose purpose names a core theme, with the keyword that matched', () => {
    const report = screenRegister(
      [entry('A', 'Die Stiftung bezweckt die Förderung der Medienkompetenz von Jugendlichen.')],
      rules,
    );
    expect(report.candidates).toHaveLength(1);
    expect(report.candidates[0].tier).toBe('core');
    expect(report.candidates[0].matches).toEqual({ medien: ['medienkompetenz'] });
  });

  it('marks a match on an adjacent theme only as adjacent, and sorts core first', () => {
    const report = screenRegister(
      [
        entry('B', 'Die Stiftung unterstützt Projekte zur Stärkung der Demokratie in der Schweiz.'),
        entry('A', 'Die Stiftung fördert unabhängigen Journalismus mit Beiträgen an Redaktionen.'),
      ],
      rules,
    );
    expect(report.candidates.map((c) => [c.name, c.tier])).toEqual([
      ['A', 'core'],
      ['B', 'adjacent'],
    ]);
    expect(report.byTier).toEqual({ core: 1, adjacent: 1 });
  });

  it('drops a foundation that runs something itself and gives no money', () => {
    const report = screenRegister(
      [entry('C', 'Die Stiftung betreibt und unterhält ein Museum für Journalismus in Bern.')],
      rules,
    );
    expect(report.candidates).toHaveLength(0);
    expect(report.notAFunder).toBe(1);
  });

  it('counts a purpose without any keyword as no match, and skips entries with no purpose', () => {
    const report = screenRegister(
      [entry('D', 'Die Stiftung fördert die Erforschung seltener Krankheiten.'), entry('E')],
      rules,
    );
    expect(report.total).toBe(2);
    expect(report.withPurpose).toBe(1);
    expect(report.noThemeMatch).toBe(1);
    expect(report.candidates).toHaveLength(0);
  });
});

describe('org-context screening rules', () => {
  it('biaslens rules parse and are for biaslens', () => {
    const parsed = screenRulesSchema.parse(
      JSON.parse(readFileSync('org-context/biaslens/screen.json', 'utf-8')),
    );
    expect(parsed.orgId).toBe('biaslens');
    expect(parsed.themes.some((t) => t.core)).toBe(true);
  });
});
