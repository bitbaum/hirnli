#!/usr/bin/env tsx
/**
 * Org Content Put — store one block an organisation authored in org-context.
 *
 * Reads `org-context/<org>/<key>.json` (or a file given), validates it against
 * the block's schema, and upserts `org_content[<key>]` for that organisation.
 * A DRY RUN unless `--write` is given.
 *
 *   themes        the organisation's theme vocabulary   (src/lib/schemas/theme.ts)
 *   triage-brief  what a triage model is told about it  (src/lib/schemas/triage-brief.ts)
 *   raise-profile what it is raising from investors     (src/lib/schemas/investor.ts)
 *
 * Usage:
 *   pnpm run org-content:put -- --org biaslens --key themes
 *   pnpm run org-content:put -- --org biaslens --key themes --write
 */

import * as fs from 'fs';
import * as path from 'path';
import type { ZodType } from 'zod';
import { requireOrgId } from './lib/require-org';
import { raiseProfileSchema } from '../src/lib/schemas/investor';
import { themeVocabularySchema } from '../src/lib/schemas/theme';
import { triageBriefSchema } from '../src/lib/schemas/triage-brief';

const BLOCKS: Record<string, { schema: ZodType; summary: (v: never) => string }> = {
  themes: {
    schema: themeVocabularySchema,
    summary: (v: { themes: { id: string; core: boolean; keywords: string[] }[] }) =>
      v.themes
        .map((t) => `${t.id}${t.core ? ' (core)' : ''}: ${t.keywords.length} keywords`)
        .join('\n  '),
  },
  'triage-brief': {
    schema: triageBriefSchema,
    summary: (v: { about: string[]; notAFit: string[] }) =>
      `about: ${v.about.length} lines   not a fit: ${v.notAFit.length} lines`,
  },
  'raise-profile': {
    schema: raiseProfileSchema,
    summary: (v: { stage?: string; sectors: string[]; built: unknown[]; notYet: unknown[] }) =>
      `stage: ${v.stage ?? 'not stated'}   sectors: ${v.sectors.join(', ')}   ` +
      `built: ${v.built.length}   not yet: ${v.notYet.length}`,
  },
};

async function main() {
  const orgId = requireOrgId();
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const keyFlag = args.indexOf('--key');
  const key = keyFlag !== -1 ? args[keyFlag + 1] : undefined;
  const block = key ? BLOCKS[key] : undefined;
  if (!key || !block) {
    console.error(`Pass --key with one of: ${Object.keys(BLOCKS).join(', ')}`);
    process.exit(1);
  }

  const file =
    args.find((a) => a.endsWith('.json')) ?? path.join('org-context', orgId, `${key}.json`);
  if (!fs.existsSync(file)) {
    console.error(`${file} does not exist.`);
    process.exit(1);
  }

  const parsed = block.schema.safeParse(JSON.parse(fs.readFileSync(file, 'utf-8')));
  if (!parsed.success) {
    console.error(`${file} is not a valid '${key}' block. Nothing was written.`);
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  console.log(`\n'${key}' for '${orgId}' from ${file}`);
  console.log(`  ${block.summary(parsed.data as never)}`);

  if (!write) {
    console.log('\n  DRY RUN. Nothing was written. Pass --write to upsert.\n');
    return;
  }

  const { sql, closeDb } = await import('./lib/db');
  const [{ exists }] = await sql<{ exists: boolean }>`
    SELECT EXISTS (SELECT 1 FROM org_profiles WHERE org_id = ${orgId}) AS exists
  `;
  if (!exists) {
    throw new Error(`No org_profiles row for '${orgId}'. Create the organisation first.`);
  }
  await sql`
    INSERT INTO org_content (org_id, key, locale, value, updated_at)
    VALUES (${orgId}, ${key}, 'de', ${JSON.stringify(parsed.data)}::jsonb, now())
    ON CONFLICT (org_id, key, locale) DO UPDATE
      SET value = EXCLUDED.value, version = org_content.version + 1, updated_at = now()
  `;
  await closeDb();
  console.log(`\n  org_content['${key}'] upserted for '${orgId}'.\n`);
}

main().catch((err) => {
  console.error('Org content put failed:', err);
  process.exit(1);
});
