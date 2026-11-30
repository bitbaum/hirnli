/**
 * Themes are each organisation's data. What these tests hold:
 *   - the stored block parses, in its new shape and in the shape first seeded;
 *   - an organisation's lookups never borrow another's;
 *   - the first tenant's vocabulary, now data, says exactly what its code said;
 *   - the migration that writes it and the file it is authored in agree;
 *   - a second organisation's themes flow through the Gesuch composer.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
  EMPTY_THEME_VOCABULARY,
  themeSchema,
  themeVocabulary,
  themeVocabularySchema,
} from '../theme';
import { foundationSchema } from '../foundation';
import { triageBriefSchema } from '../triage-brief';
import { composeGesuch } from '@/lib/domain/gesuch-composer';
import { makeFoundation, makeStory, makeTenant } from '@/lib/domain/__tests__/fixtures';
import { storiesBlockSchema } from '@/lib/content/stories-source';
import { LESEWERK_STORY } from '@/lib/domain/__tests__/story-fixture';
import { tenantStory } from '@/lib/content/story-engine';

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf-8'));

const MIGRATION = readFileSync('src/lib/db/migrations/0020_themes_as_data.sql', 'utf-8');

/**
 * The organisation migration 0020 writes for, read from the migration itself,
 * so no tenant's name has to be written into this file.
 */
const MIGRATED_ORG = MIGRATION.match(/SELECT '([a-z0-9-]+)', 'themes'/)![1];

/** Every organisation that has authored a vocabulary in org-context. */
const ORGS_WITH_THEMES = readdirSync('org-context').filter((d) =>
  existsSync(`org-context/${d}/themes.json`),
);

describe('themeVocabularySchema', () => {
  it('parses the shape the block was first seeded in: a record keyed by id', () => {
    const legacy = {
      klima: {
        id: 'klima',
        label: 'Klima',
        icon: '🌍',
        description: 'x',
        color: 'var(--color-theme-klima)',
      },
    };
    const parsed = themeVocabularySchema.parse(legacy);
    expect(parsed.themes).toHaveLength(1);
    expect(parsed.themes[0].label).toBe('Klima');
    // Not a hex value, so dropped rather than failing the row.
    expect(parsed.themes[0].color).toBeUndefined();
  });

  it('refuses two themes with one id', () => {
    const dup = {
      themes: [
        { id: 'a', label: 'A' },
        { id: 'a', label: 'B' },
      ],
    };
    expect(themeVocabularySchema.safeParse(dup).success).toBe(false);
  });

  it('refuses an id that is not kebab-case', () => {
    expect(themeSchema.safeParse({ id: 'Medien Kompetenz', label: 'x' }).success).toBe(false);
  });
});

describe('themeVocabulary', () => {
  const v = themeVocabulary(
    [
      { id: 'medien', label: 'Medien', competency: 'kommunikation' },
      { id: 'demokratie', label: 'Demokratie', story: 'medien' },
      { id: 'bern', label: 'Bern', kind: 'region' },
      { id: 'bildung', label: 'Bildung', color: '#123456' },
    ].map((t) => themeSchema.parse(t)),
  );

  it('shows an id it does not define under the id itself, in grey', () => {
    expect(v.label('unbekannt')).toBe('unbekannt');
    expect(v.color('unbekannt')).toBe('#95A5A6');
    expect(v.has('unbekannt')).toBe(false);
  });

  it('gives a theme without a colour one from the palette, and keeps a stated one', () => {
    expect(v.color('medien')).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(v.color('bildung')).toBe('#123456');
  });

  it('maps a theme to its own story section unless it names another', () => {
    expect(v.storyKey('medien')).toBe('medien');
    expect(v.storyKey('demokratie')).toBe('medien');
    expect(v.storyKey('unbekannt')).toBe('unbekannt');
  });

  it('finds the competency slot through the first theme of a section', () => {
    expect(v.competency('medien')).toBe('kommunikation');
    expect(v.competency('bildung')).toBe('bildung');
  });

  it('orders story sections as the vocabulary lists them, without regions', () => {
    expect(v.storyPriority()).toEqual(['medien', 'bildung']);
    expect(v.isRegion('bern')).toBe(true);
  });

  it('is empty for an organisation that has described no themes', () => {
    expect(EMPTY_THEME_VOCABULARY.themes).toHaveLength(0);
    expect(EMPTY_THEME_VOCABULARY.storyPriority()).toEqual([]);
  });
});

describe('the first tenant’s vocabulary, now data', () => {
  const file = themeVocabularySchema.parse(readJson(`org-context/${MIGRATED_ORG}/themes.json`));
  const v = themeVocabulary(file.themes);

  // What the code said before themes became data: THEME_ID_TO_STORY_KEY,
  // THEME_COMPETENCY and THEME_PRIORITY, copied here as the specification the
  // port must meet.
  const STORY = {
    klima: 'klima',
    kreislaufwirtschaft: 'kreislaufwirtschaft',
    'soziale-integration': 'sozial',
    'digitale-bildung': 'bildung',
    'digitale-souveraenitaet': 'digital',
    zuerich: 'klima',
    arbeitsintegration: 'sozial',
  };
  const COMPETENCY = {
    klima: 'environmental',
    kreislaufwirtschaft: 'technical',
    sozial: 'social',
    bildung: 'bildung',
    digital: 'digital',
  };
  const PRIORITY_FIRST_TO_LAST = ['klima', 'sozial', 'kreislaufwirtschaft', 'bildung', 'digital'];

  it('maps every theme to the story section the code mapped it to', () => {
    for (const [id, key] of Object.entries(STORY)) expect(v.storyKey(id), id).toBe(key);
  });

  it('draws on the same competency slot for every section', () => {
    for (const [key, slot] of Object.entries(COMPETENCY)) expect(v.competency(key), key).toBe(slot);
  });

  it('leads with the same section the code led with', () => {
    expect(v.storyPriority()).toEqual(PRIORITY_FIRST_TO_LAST);
  });

  it('keeps the four core themes and the region', () => {
    expect(file.themes.filter((t) => t.core).map((t) => t.id)).toEqual([
      'arbeitsintegration',
      'kreislaufwirtschaft',
      'digitale-bildung',
      'digitale-souveraenitaet',
    ]);
    expect(v.isRegion('zuerich')).toBe(true);
  });

  it('is exactly what migration 0020 writes, and so is its triage brief', () => {
    const block = (tag: string) => {
      const open = `$${tag}$`;
      const from = MIGRATION.indexOf(open) + open.length;
      return JSON.parse(MIGRATION.slice(from, MIGRATION.indexOf(open, from)));
    };
    expect(block('themes')).toEqual(readJson(`org-context/${MIGRATED_ORG}/themes.json`));
    expect(block('brief')).toEqual(readJson(`org-context/${MIGRATED_ORG}/triage-brief.json`));
  });

  it('every organisation with themes has a triage brief that parses', () => {
    expect(ORGS_WITH_THEMES.length).toBeGreaterThan(1);
    for (const org of ORGS_WITH_THEMES) {
      const brief = readJson(`org-context/${org}/triage-brief.json`);
      expect(triageBriefSchema.safeParse(brief).success, org).toBe(true);
    }
  });
});

describe('a second organisation’s themes', () => {
  const biaslens = themeVocabularySchema.parse(readJson('org-context/biaslens/themes.json'));
  const themes = themeVocabulary(biaslens.themes);

  it('its vocabulary file parses, and its core themes come first', () => {
    expect(biaslens.themes.length).toBeGreaterThan(0);
    const firstNonCore = biaslens.themes.findIndex((t) => !t.core);
    expect(biaslens.themes.slice(firstNonCore).every((t) => !t.core)).toBe(true);
  });

  it('a foundation assessed in its themes is a valid foundation', () => {
    // Before, `themes` was an enum of the first tenant's ids, and a row like
    // this failed to parse and vanished from the organisation's pages.
    const f = makeFoundation({ themes: ['journalismus', 'demokratie'] });
    expect(foundationSchema.safeParse(f).success).toBe(true);
  });

  it('the Gesuch leads with its own preferred section and names it by its own label', () => {
    const tenant = makeTenant();
    const block = storiesBlockSchema.parse({
      ...LESEWERK_STORY,
      WHY: {
        medienkompetenz: LESEWERK_STORY.WHY.bildung,
        journalismus: LESEWERK_STORY.WHY.digital,
      },
    });
    const story = tenantStory(tenant, block, themes);
    const f = makeFoundation({ themes: ['journalismus', 'medienkompetenz'], priority: 1 });
    const g = composeGesuch(story, f);
    expect(g.themes.primary).toBe('medienkompetenz');
    expect(g.themes.all.map((t) => t.label)).toEqual([
      'Journalismus und Medienqualität',
      'Medienkompetenz',
    ]);
  });

  it('never borrows the fixture organisation’s labels', () => {
    const f = makeFoundation({ themes: ['kreislaufwirtschaft'], priority: 1 });
    const story = tenantStory(makeTenant(), makeStory().raw, themes);
    const g = composeGesuch(story, f);
    expect(g.themes.all.map((t) => t.label)).toEqual(['kreislaufwirtschaft']);
  });
});
