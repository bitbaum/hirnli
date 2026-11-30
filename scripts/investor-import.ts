#!/usr/bin/env tsx
/**
 * Investor Import — load a hand-curated, sourced list into the register.
 *
 * Reads a file in the shape of `investorSeedFileSchema`
 * (data/investors/*.json), validates every row, and upserts into
 * `fundraising_investors`. The schema refuses a fact without a source URL and
 * a read date, so an unsourced row cannot be imported.
 *
 * A DRY RUN unless `--write` is given: it prints what would be written and
 * touches nothing. This script fetches nothing from the web and there must not
 * be one that does (AGENTS.md, "Data Integrity Rules").
 *
 * Usage:
 *   pnpm run investors:import -- data/investors/seed-2026-11-29.json
 *   pnpm run investors:import -- data/investors/seed-2026-11-29.json --write
 */

import * as fs from 'fs';
import { investorSeedFileSchema } from '../src/lib/schemas/investor';

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const file = args.find((a) => a.endsWith('.json'));
  if (!file || !fs.existsSync(file)) {
    console.error('Usage: tsx scripts/investor-import.ts <file.json> [--write]');
    process.exit(1);
  }

  const parsed = investorSeedFileSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf-8')));
  if (!parsed.success) {
    console.error(`${file} is not a valid investor list. Nothing was written.`);
    for (const issue of parsed.error.issues.slice(0, 20)) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  const { investors, dropped, curation } = parsed.data;

  const ids = new Set<string>();
  for (const inv of investors) {
    if (ids.has(inv.id)) {
      console.error(`Duplicate id '${inv.id}'. Nothing was written.`);
      process.exit(1);
    }
    ids.add(inv.id);
  }

  console.log(`\n${file}`);
  console.log(`  Curation: ${curation}`);
  console.log(`  Rows: ${investors.length}   Dropped leads: ${dropped.length}\n`);
  for (const inv of investors) {
    const missing = Object.keys(inv.notSourced);
    console.log(
      `  ${inv.id.padEnd(28)} deals=${inv.recentDeals.length}  not sourced: ${
        missing.length > 0 ? missing.join(', ') : 'none'
      }`,
    );
  }
  for (const d of dropped) console.log(`  dropped: ${d.name} (${d.reason})`);

  if (!write) {
    console.log('\n  DRY RUN. Nothing was written. Pass --write to upsert.\n');
    return;
  }

  // Imported here so a dry run needs no database.
  const { sql, closeDb } = await import('./lib/db');
  for (const inv of investors) {
    await sql`
      INSERT INTO fundraising_investors (id, name, data, updated_at)
      VALUES (${inv.id}, ${inv.name}, ${JSON.stringify(inv)}::jsonb, now())
      ON CONFLICT (id) DO UPDATE
        SET name = EXCLUDED.name, data = EXCLUDED.data, updated_at = now()
    `;
  }
  await closeDb();
  console.log(`\n  Upserted ${investors.length} investors.\n`);
}

main().catch((err) => {
  console.error('Investor import failed:', err);
  process.exit(1);
});
