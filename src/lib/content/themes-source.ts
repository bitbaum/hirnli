/**
 * One organisation's theme vocabulary, from `org_content['themes']`.
 *
 * An organisation that has written none gets the empty vocabulary, never
 * another organisation's (the rule in `org-content.ts`). A row that exists but
 * does not parse throws, for the same reason: absent is a normal state,
 * malformed is a mistake somebody has to see.
 *
 * Shape and the lookups readers need: `src/lib/schemas/theme.ts`.
 */

import { cache } from 'react';
import { getOrgContent } from './org-content';
import {
  EMPTY_THEME_VOCABULARY,
  themeVocabulary,
  themeVocabularySchema,
  type ThemeVocabulary,
} from '@/lib/schemas/theme';

export const getThemeVocabulary = cache(async (orgId?: string): Promise<ThemeVocabulary> => {
  const stored = await getOrgContent('themes', themeVocabularySchema, orgId ? { orgId } : {});
  return stored ? themeVocabulary(stored.themes) : EMPTY_THEME_VOCABULARY;
});
