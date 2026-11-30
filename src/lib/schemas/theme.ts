/**
 * An organisation's themes: the fields of work it is matched on, as data.
 *
 * A theme vocabulary is one organisation's description of its own work, so it
 * cannot be a code enum. It used to be: `ThemeId` listed one organisation's
 * seven fields of work, and every foundation, filter, badge, score and Gesuch on
 * the platform was described in them. A second organisation whose work is media
 * literacy had no theme to be matched on, and an assessment it stored with its
 * own theme ids failed to parse and silently disappeared from its pages.
 *
 * Now each organisation's vocabulary is `org_content['themes']`, read through
 * `src/lib/content/themes-source.ts`. A theme id is any kebab-case string; what
 * it means is whatever the reading organisation's vocabulary says.
 *
 * ── What one theme carries ──────────────────────────────────────────────────
 *   label, description, icon, color   how it is shown
 *   kind                              'topic', or 'region' for a place
 *                                     ("Region Zürich"), which never leads a
 *                                     Gesuch while a topic matches
 *   core                              part of the organisation's core work
 *                                     (screening only; scoring weights live in
 *                                     `org_scoring`)
 *   story                             which section of the organisation's story
 *                                     (`WHY.<key>`) a Gesuch draws on for it.
 *                                     Defaults to the theme's own id. Several
 *                                     themes may share one section.
 *   competency                        which HOW competency slot goes with that
 *                                     section. Defaults to the story key.
 *   keywords, compounds               how register text is classified into this
 *                                     theme (`scripts/lib/theme-classifier.ts`)
 *
 * Order is meaning: themes are listed in the order the organisation would lead
 * with them. The first theme whose story section a foundation matches becomes
 * the primary theme of the Gesuch.
 *
 * ── What absence means ──────────────────────────────────────────────────────
 * An organisation with no vocabulary has no themes. It never borrows another
 * organisation's: that is the contamination this module exists to end. A theme
 * id a vocabulary does not define is still shown, under its own id, because it
 * is that organisation's stored data and hiding it would hide a fact.
 */

import { z } from 'zod';
import { CHART_COLORS } from '../config/chart-colors';

/** kebab-case, the same rule as every other slug on the platform. */
export const themeIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'expected a kebab-case theme id');
export type ThemeId = z.infer<typeof themeIdSchema>;

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected a #rrggbb hex colour');
const keyword = z.string().min(2);

export const themeSchema = z
  .object({
    id: themeIdSchema,
    label: z.string().min(1),
    description: z.string().min(1).optional(),
    icon: z.string().min(1).optional(),
    color: hexColor.optional(),
    kind: z.enum(['topic', 'region']).default('topic'),
    core: z.boolean().default(false),
    story: themeIdSchema.optional(),
    competency: z.string().min(1).optional(),
    /** Lower-case substrings; any one in a name or purpose assigns the theme. */
    keywords: z.array(keyword).default([]),
    /**
     * Combinations: each entry is a list of keyword groups, and the theme is
     * assigned when every group has a hit ("an education word AND an IT word").
     */
    compounds: z.array(z.array(z.array(keyword).min(1)).min(2)).default([]),
  })
  .strict();

export type Theme = z.infer<typeof themeSchema>;
export type ThemeInput = z.input<typeof themeSchema>;

/**
 * The legacy record shape carried keys this schema does not have. Keep only the
 * known ones, and drop a colour that is not a hex value, so an old row parses.
 */
function pickKnown(t: unknown): unknown {
  if (!t || typeof t !== 'object') return t;
  const src = t as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(themeSchema.shape)) if (src[k] !== undefined) out[k] = src[k];
  if (typeof out.color === 'string' && !/^#[0-9a-fA-F]{6}$/.test(out.color)) delete out.color;
  return out;
}

/**
 * The stored block. Also accepts the earlier shape, a record keyed by id (how
 * the block was first seeded), so a row written before this schema still parses.
 */
export const themeVocabularySchema = z.preprocess(
  (raw) =>
    raw && typeof raw === 'object' && !Array.isArray(raw) && !('themes' in raw)
      ? { themes: Object.values(raw as Record<string, unknown>).map(pickKnown) }
      : raw,
  z
    .object({
      /** Who wrote this vocabulary, when and from what. */
      basis: z.string().min(1).optional(),
      themes: z.array(themeSchema),
    })
    .strict()
    .superRefine((v, ctx) => {
      const seen = new Set<string>();
      for (const [i, t] of v.themes.entries()) {
        if (seen.has(t.id)) {
          ctx.addIssue({ code: 'custom', path: ['themes', i, 'id'], message: `duplicate ${t.id}` });
        }
        seen.add(t.id);
      }
    }),
);

export type StoredThemeVocabulary = z.infer<typeof themeVocabularySchema>;

/** What a Gesuch needs to show one theme. */
export const themeMetadataSchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.string(),
  color: z.string(),
});

export type ThemeMetadata = z.infer<typeof themeMetadataSchema>;

/** Colours for themes that state none, in vocabulary order. */
const PALETTE = [
  CHART_COLORS.blue,
  CHART_COLORS.green,
  CHART_COLORS.orange,
  CHART_COLORS.purple,
  CHART_COLORS.teal,
  CHART_COLORS.red,
  CHART_COLORS.amber,
] as const;

/** A theme id the vocabulary does not define is drawn in this grey. */
const UNKNOWN_COLOR = CHART_COLORS.concrete;

/**
 * One organisation's vocabulary, with the lookups every reader needs.
 *
 * Pure and serialisable at its root (`themes`), so the server can resolve it
 * once and hand the list to client components, which rebuild it with
 * `themeVocabulary(list)`.
 */
export interface ThemeVocabulary {
  readonly themes: readonly Theme[];
  get(id: string): Theme | undefined;
  has(id: string): boolean;
  /** The label, or the id itself for a theme this vocabulary does not define. */
  label(id: string): string;
  icon(id: string): string;
  color(id: string): string;
  isRegion(id: string): boolean;
  /** The story section (`WHY.<key>`) a theme draws on. */
  storyKey(id: string): string;
  /** The HOW competency slot that goes with a story section. */
  competency(storyKey: string): string;
  /** The label of the first theme that draws on a story section. */
  storyLabel(storyKey: string): string;
  /** Story sections in the order the organisation would lead with them. */
  storyPriority(): string[];
  /** The display shape a Gesuch uses. */
  metadata(id: string): ThemeMetadata;
}

export function themeVocabulary(themes: readonly Theme[]): ThemeVocabulary {
  const byId = new Map(themes.map((t, i) => [t.id, { theme: t, index: i }]));
  const storyKey = (id: string) => byId.get(id)?.theme.story ?? id;

  const firstForStory = (key: string) => themes.find((t) => (t.story ?? t.id) === key);

  const vocabulary: ThemeVocabulary = {
    themes,
    get: (id) => byId.get(id)?.theme,
    has: (id) => byId.has(id),
    label: (id) => byId.get(id)?.theme.label ?? id,
    icon: (id) => byId.get(id)?.theme.icon ?? '',
    color: (id) => {
      const hit = byId.get(id);
      if (!hit) return UNKNOWN_COLOR;
      return hit.theme.color ?? PALETTE[hit.index % PALETTE.length];
    },
    isRegion: (id) => byId.get(id)?.theme.kind === 'region',
    storyKey,
    competency: (key) => {
      const t = firstForStory(key);
      return t?.competency ?? key;
    },
    storyLabel: (key) => firstForStory(key)?.label ?? key,
    storyPriority: () => {
      const seen: string[] = [];
      for (const t of themes) {
        if (t.kind === 'region') continue;
        const key = t.story ?? t.id;
        if (!seen.includes(key)) seen.push(key);
      }
      return seen;
    },
    metadata: (id) => ({
      id,
      label: vocabulary.label(id),
      icon: vocabulary.icon(id),
      color: vocabulary.color(id),
    }),
  };
  return vocabulary;
}

/** An organisation that has described no themes. */
export const EMPTY_THEME_VOCABULARY: ThemeVocabulary = themeVocabulary([]);
