/**
 * How a public programme stands for one organisation: which of its themes the
 * programme's stated purpose speaks to, and whether its legal standing lets it
 * apply. Pure; the programme and the organisation are passed in.
 */

import type { Programme } from '@/lib/schemas/programme';
import type { ThemeVocabulary } from '@/lib/schemas/theme';
import type { LegalStanding } from './legal-standing';
import { matchThemes } from './theme-match';

export type ProgrammeFit = {
  /** Theme ids the programme's own words hit, by the organisation's keywords. */
  themes: string[];
  /** The page asks for a legal person and the organisation has none. */
  closedWithoutEntity: boolean;
};

export function programmeFit(
  programme: Programme,
  vocabulary: ThemeVocabulary,
  standing: LegalStanding,
): ProgrammeFit {
  // Only what the programme says about itself: its name and what it funds.
  const text = [programme.name, programme.funds.value, programme.funds.quote ?? '']
    .join(' ')
    .toLowerCase();
  return {
    themes: Object.keys(matchThemes(text, vocabulary)),
    closedWithoutEntity:
      !standing.hasEntity && programme.whoMayApply?.value.legalEntity === 'required',
  };
}

/** Open before closed, then more themes hit, then by name. */
export function compareProgrammes(
  a: { programme: Programme; fit: ProgrammeFit },
  b: { programme: Programme; fit: ProgrammeFit },
): number {
  return (
    Number(a.fit.closedWithoutEntity) - Number(b.fit.closedWithoutEntity) ||
    b.fit.themes.length - a.fit.themes.length ||
    a.programme.name.localeCompare(b.programme.name)
  );
}
