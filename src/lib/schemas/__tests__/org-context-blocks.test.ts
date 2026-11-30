/**
 * Every organisation's stored blocks in `org-context/` parse.
 *
 * These files are what `pnpm run org-content:put` writes into `org_content`.
 * A block that no longer matches its schema would be refused on the day
 * somebody stores it; this says so on the day it is written.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { themeVocabularySchema } from '../theme';
import { triageBriefSchema } from '../triage-brief';
import { raiseProfileSchema } from '../investor';

const ROOT = 'org-context';
const BLOCKS = {
  'themes.json': themeVocabularySchema,
  'triage-brief.json': triageBriefSchema,
  'raise-profile.json': raiseProfileSchema,
} as const;

const orgs = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
  .map((d) => d.name);

describe('org-context blocks', () => {
  it('finds the organisations', () => {
    expect(orgs.length).toBeGreaterThanOrEqual(3);
  });

  for (const org of orgs) {
    for (const [file, schema] of Object.entries(BLOCKS)) {
      const path = join(ROOT, org, file);
      if (!existsSync(path)) continue;
      it(`${org}/${file} matches its schema`, () => {
        const parsed = schema.safeParse(JSON.parse(readFileSync(path, 'utf-8')));
        expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
      });
    }
  }

  it('an organisation leads with its core themes', () => {
    for (const org of orgs) {
      const path = join(ROOT, org, 'themes.json');
      if (!existsSync(path)) continue;
      const { themes } = themeVocabularySchema.parse(JSON.parse(readFileSync(path, 'utf-8')));
      const topics = themes.filter((t) => t.kind === 'topic');
      expect(
        topics.some((t) => t.core),
        org,
      ).toBe(true);
    }
  });
});
