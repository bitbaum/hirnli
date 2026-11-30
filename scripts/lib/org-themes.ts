/**
 * An organisation's themes and triage brief, for standalone scripts.
 *
 * The scripts' counterpart to `src/lib/content/themes-source.ts`: these are
 * `tsx` one-shots with the raw `pg` connection and no request, so they read the
 * rows themselves. Same rule as there: no vocabulary means no themes, never
 * another organisation's, and a script that classifies or triages for an
 * organisation without one refuses to start rather than writing a register
 * full of unthemed assessments.
 */

import { query } from './db';
import {
  themeVocabulary,
  themeVocabularySchema,
  type ThemeVocabulary,
} from '../../src/lib/schemas/theme';
import { triageBriefSchema, type TriageBrief } from '../../src/lib/schemas/triage-brief';

async function readBlock(orgId: string, key: string): Promise<unknown | null> {
  const rows = await query<{ value: unknown }>(
    "select value from org_content where org_id = $1 and key = $2 and locale = 'de'",
    [orgId, key],
  );
  return rows[0]?.value ?? null;
}

export async function requireThemeVocabulary(orgId: string): Promise<ThemeVocabulary> {
  const raw = await readBlock(orgId, 'themes');
  if (raw === null) {
    throw new Error(
      `'${orgId}' has no theme vocabulary. Write org-context/${orgId}/themes.json and run\n` +
        `  pnpm run org-content:put -- --org ${orgId} --key themes --write`,
    );
  }
  const v = themeVocabulary(themeVocabularySchema.parse(raw).themes);
  if (v.themes.length === 0) throw new Error(`'${orgId}' has an empty theme vocabulary.`);
  return v;
}

export interface OrgForTriage {
  name: string;
  themes: ThemeVocabulary;
  brief: TriageBrief;
}

/** Everything a triage prompt needs about the organisation it triages for. */
export async function requireOrgForTriage(orgId: string): Promise<OrgForTriage> {
  const [profileRows, themes, rawBrief] = await Promise.all([
    query<{ name: string }>("select profile->>'name' as name from org_profiles where org_id = $1", [
      orgId,
    ]),
    requireThemeVocabulary(orgId),
    readBlock(orgId, 'triage-brief'),
  ]);
  const name = profileRows[0]?.name;
  if (!name) throw new Error(`No org_profiles row for '${orgId}'.`);
  if (rawBrief === null) {
    throw new Error(
      `'${orgId}' has no triage brief. Write org-context/${orgId}/triage-brief.json and run\n` +
        `  pnpm run org-content:put -- --org ${orgId} --key triage-brief --write`,
    );
  }
  return { name, themes, brief: triageBriefSchema.parse(rawBrief) };
}

/** One line per theme, for a prompt's list of themes the model may assign. */
export function availableThemesList(themes: ThemeVocabulary, sep = ' — '): string {
  return themes.themes
    .map((t) => `  "${t.id}": ${t.label}${t.description ? `${sep}${t.description}` : ''}`)
    .join('\n');
}

/** When the model may assign each theme: the brief's line, or one from the keywords. */
export function themeValidationLines(org: OrgForTriage): string {
  return org.themes.themes
    .filter((t) => t.kind === 'topic')
    .map((t) => {
      const rule =
        org.brief.validation[t.id] ??
        (t.keywords.length > 0
          ? `NUR wenn der Zweck eines dieser Wörter (oder ein Wort, das so beginnt) enthält: ${t.keywords
              .slice(0, 5)
              .map((k) => `"${k}"`)
              .join(', ')}`
          : null);
      return rule ? `- "${t.id}": ${rule}` : null;
    })
    .filter((l): l is string => l !== null)
    .join('\n');
}

export const bullets = (lines: readonly string[]) => lines.map((l) => `- ${l}`).join('\n');

/** The organisation's name as its profile states it. */
export async function requireOrgName(orgId: string): Promise<string> {
  const rows = await query<{ name: string }>(
    "select profile->>'name' as name from org_profiles where org_id = $1",
    [orgId],
  );
  const name = rows[0]?.name;
  if (!name) throw new Error(`No org_profiles row for '${orgId}'.`);
  return name;
}
