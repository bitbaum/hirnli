/**
 * Which of an organisation's themes a text speaks to, by the organisation's
 * own keywords and compounds (src/lib/schemas/theme.ts).
 *
 * One rule for every kind of funder: the register screen applies it to a
 * foundation's registered purpose, the programme list to what a public
 * programme says it funds. A hit is a reason to read, not an assessment.
 */

import type { Theme, ThemeVocabulary } from '@/lib/schemas/theme';

export function themeHits(theme: Theme, textLower: string): string[] {
  const hits = theme.keywords.filter((kw) => textLower.includes(kw.toLowerCase()));
  for (const groups of theme.compounds) {
    const matched = groups.map((g) => g.find((kw) => textLower.includes(kw.toLowerCase())));
    if (matched.every((m): m is string => m !== undefined)) hits.push(matched.join(' + '));
  }
  return hits;
}

/** Theme id → the words that assigned it, in the vocabulary's order. */
export function matchThemes(textLower: string, themes: ThemeVocabulary): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const theme of themes.themes) {
    const hits = themeHits(theme, textLower);
    if (hits.length > 0) out[theme.id] = hits;
  }
  return out;
}

/** The organisation's themes a foundation's name and purpose mention. */
