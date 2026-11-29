/**
 * Keyword screen of the public register for ONE organisation, from a file.
 *
 * `pipeline-graduate.ts` phase 1 does the same job against the database with
 * `THEME_RULES`, which are the first organisation's fields of work. Run for a
 * second organisation it would answer "which foundations suit the first one".
 * This module takes the rules as an argument instead, so an organisation's
 * screen is decided by its own file (`org-context/<org>/screen.json`).
 *
 * Pure: no database, no network, no model. It reads register text and counts.
 * What it produces is a list of CANDIDATES. A keyword in a registered purpose
 * says the foundation is worth reading about, not that it would fund anyone.
 */

import { z } from 'zod';
import { detectApplicationMethod, scoreFunderOperator } from './theme-classifier';

export const screenRulesSchema = z
  .object({
    orgId: z.string().min(1),
    /** When and from what these rules were written, so a reader can judge them. */
    basis: z.string().min(1),
    themes: z
      .array(
        z
          .object({
            id: z.string().min(1),
            label: z.string().min(1),
            /** A core theme is what the organisation does; the others are adjacent. */
            core: z.boolean(),
            /** Lower-case substrings looked for in the name and the purpose. */
            keywords: z.array(z.string().min(3)).min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

export type ScreenRules = z.infer<typeof screenRulesSchema>;

export interface RegisterEntry {
  name: string;
  uid: string;
  city: string;
  purpose?: string;
}

export type ScreenTier = 'core' | 'adjacent';

export interface ScreenCandidate {
  name: string;
  uid: string;
  city: string;
  tier: ScreenTier;
  /** Theme id → the keywords that matched, so every hit can be checked by eye. */
  matches: Record<string, string[]>;
  funderScore: number;
  operatorScore: number;
  applicationMethod: ReturnType<typeof detectApplicationMethod>;
  purpose: string;
}

export interface ScreenReport {
  orgId: string;
  total: number;
  withPurpose: number;
  noThemeMatch: number;
  notAFunder: number;
  candidates: ScreenCandidate[];
  byTier: Record<ScreenTier, number>;
  byTheme: Record<string, number>;
}

/** Purposes shorter than this say nothing a keyword could be matched in. */
const MIN_PURPOSE_LENGTH = 30;

export function screenRegister(entries: RegisterEntry[], rules: ScreenRules): ScreenReport {
  const candidates: ScreenCandidate[] = [];
  let withPurpose = 0;
  let noThemeMatch = 0;
  let notAFunder = 0;

  for (const entry of entries) {
    const purpose = entry.purpose ?? '';
    if (purpose.length <= MIN_PURPOSE_LENGTH) continue;
    withPurpose++;

    const text = `${entry.name} ${purpose}`.toLowerCase();
    const matches: Record<string, string[]> = {};
    let core = false;
    for (const theme of rules.themes) {
      const hits = theme.keywords.filter((kw) => text.includes(kw.toLowerCase()));
      if (hits.length === 0) continue;
      matches[theme.id] = hits;
      if (theme.core) core = true;
    }
    if (Object.keys(matches).length === 0) {
      noThemeMatch++;
      continue;
    }

    // Same test as pipeline-graduate phase 1: a foundation whose purpose reads
    // as running something itself, with no sign that it gives money, is not a
    // funder for anybody.
    const { funder, operator } = scoreFunderOperator(purpose);
    if (funder <= operator) {
      notAFunder++;
      continue;
    }

    candidates.push({
      name: entry.name,
      uid: entry.uid,
      city: entry.city,
      tier: core ? 'core' : 'adjacent',
      matches,
      funderScore: funder,
      operatorScore: operator,
      applicationMethod: detectApplicationMethod(purpose),
      purpose,
    });
  }

  const themeCount = (c: ScreenCandidate) => Object.keys(c.matches).length;
  candidates.sort(
    (a, b) =>
      Number(b.tier === 'core') - Number(a.tier === 'core') ||
      themeCount(b) - themeCount(a) ||
      b.funderScore - a.funderScore ||
      a.name.localeCompare(b.name),
  );

  const byTier: Record<ScreenTier, number> = { core: 0, adjacent: 0 };
  const byTheme: Record<string, number> = {};
  for (const c of candidates) {
    byTier[c.tier]++;
    for (const id of Object.keys(c.matches)) byTheme[id] = (byTheme[id] ?? 0) + 1;
  }

  return {
    orgId: rules.orgId,
    total: entries.length,
    withPurpose,
    noThemeMatch,
    notAFunder,
    candidates,
    byTier,
    byTheme,
  };
}
