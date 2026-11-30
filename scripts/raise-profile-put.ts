#!/usr/bin/env tsx
/**
 * Raise Profile — store what one organisation is raising from investors.
 *
 * Reads `org-context/<org>/raise-profile.json` (or a file given), validates it
 * against `raiseProfileSchema`, and upserts `org_content['raise-profile']` for
 * that organisation. A DRY RUN unless `--write` is given.
 *
 * Usage:
 *   pnpm run raise-profile:put -- --org biaslens
 *   pnpm run raise-profile:put -- --org biaslens --write
 */

import * as fs from 'fs';
import * as path from 'path';
import { requireOrgId } from './lib/require-org';
import { raiseProfileSchema } from '../src/lib/schemas/investor';

async function main() {
  const orgId = requireOrgId();
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const file =
    args.find((a) => a.endsWith('.json')) ?? path.join('org-context', orgId, 'raise-profile.json');
  if (!fs.existsSync(file)) {
    console.error(`${file} does not exist.`);
    process.exit(1);
  }

  const parsed = raiseProfileSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf-8')));
  if (!parsed.success) {
    console.error(`${file} is not a valid raise profile. Nothing was written.`);
    for (const issue of parsed.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  const profile = parsed.data;

  console.log(`\nRaise profile for '${orgId}' from ${file}`);
  console.log(`  stage: ${profile.stage ?? 'not stated'}   sectors: ${profile.sectors.join(', ')}`);
  console.log(
    `  region: ${profile.region ?? 'not stated'}   amount: ${profile.amount ? 'stated' : 'not stated'}`,
  );
  console.log(`  built: ${profile.built.length} lines   not yet: ${profile.notYet.length} lines`);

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
    VALUES (${orgId}, 'raise-profile', 'de', ${JSON.stringify(profile)}::jsonb, now())
    ON CONFLICT (org_id, key, locale) DO UPDATE
      SET value = EXCLUDED.value, version = org_content.version + 1, updated_at = now()
  `;
  await closeDb();
  console.log(`\n  org_content['raise-profile'] upserted for '${orgId}'.\n`);
}

main().catch((err) => {
  console.error('Raise profile failed:', err);
  process.exit(1);
});
