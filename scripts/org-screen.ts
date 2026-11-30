#!/usr/bin/env tsx
/**
 * Org Screen — keyword screen of the public register for one organisation.
 *
 * Reads a register snapshot (`pnpm run zefix:download`) and the organisation's
 * own theme vocabulary (`org-context/<org>/themes.json`), and writes the candidates to
 * `research/org-screen/<org>-<date>.json`.
 *
 * Reads no database and writes none; calls no model; contacts nobody. The
 * result is a reading list for a person, not an assessment: storing a second
 * organisation's assessments needs themes to be per-organisation data first
 * (docs/FUNDERS.md, "What is still foundation-shaped").
 *
 * Usage:
 *   pnpm run screen:org -- --org biaslens
 *   pnpm run screen:org -- --org biaslens --register research/zefix-register-2026-11-29.json
 */

import * as fs from 'fs';
import * as path from 'path';
import { requireOrgId } from './lib/require-org';
import { screenRegister, type RegisterEntry } from './lib/org-screen';
import { themeVocabulary, themeVocabularySchema } from '../src/lib/schemas/theme';

function latestRegister(): string | null {
  const dir = path.resolve('research');
  if (!fs.existsSync(dir)) return null;
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^zefix-register-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort();
  const last = files.at(-1);
  return last ? path.join(dir, last) : null;
}

function main() {
  const orgId = requireOrgId();
  const args = process.argv.slice(2);
  const registerFlag = args.indexOf('--register');
  const registerPath = registerFlag !== -1 ? args[registerFlag + 1] : latestRegister();
  if (!registerPath || !fs.existsSync(registerPath)) {
    console.error('No register snapshot found. Run `pnpm run zefix:download` first.');
    process.exit(1);
  }

  const rulesPath = path.resolve('org-context', orgId, 'themes.json');
  if (!fs.existsSync(rulesPath)) {
    console.error(`No theme vocabulary for '${orgId}': ${rulesPath} does not exist.`);
    process.exit(1);
  }
  const stored = themeVocabularySchema.parse(JSON.parse(fs.readFileSync(rulesPath, 'utf-8')));
  const themes = themeVocabulary(stored.themes);
  if (!stored.themes.some((t) => t.keywords.length > 0 || t.compounds.length > 0)) {
    console.error(`${rulesPath} has no keywords; nothing can be matched.`);
    process.exit(1);
  }

  const register = JSON.parse(fs.readFileSync(registerPath, 'utf-8')) as {
    meta: { date: string; source: string };
    foundations: RegisterEntry[];
  };
  if (!register.foundations.some((f) => f.purpose)) {
    console.error(
      `${registerPath} carries no purpose text. It was downloaded before the\n` +
        'download recorded purposes; run `pnpm run zefix:download` again.',
    );
    process.exit(1);
  }

  const report = screenRegister(register.foundations, orgId, themes);

  console.log(`\nKeyword screen for '${orgId}'`);
  console.log(`  Register: ${registerPath} (${register.meta.source}, ${register.meta.date})`);
  console.log(`  Rules:    ${rulesPath}`);
  console.log(`  Foundations in the register:        ${report.total}`);
  console.log(`  With a registered purpose:          ${report.withPurpose}`);
  console.log(`  No keyword of this organisation:    ${report.noThemeMatch}`);
  console.log(`  Keyword match, but not a funder:    ${report.notAFunder}`);
  console.log(`  Candidates:                         ${report.candidates.length}`);
  console.log(`    core theme matched:               ${report.byTier.core}`);
  console.log(`    adjacent theme only:              ${report.byTier.adjacent}`);
  for (const theme of stored.themes) {
    console.log(`    ${theme.id.padEnd(22)} ${report.byTheme[theme.id] ?? 0}`);
  }

  const outDir = path.resolve('research/org-screen');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${orgId}-${register.meta.date}.json`);
  fs.writeFileSync(
    outPath,
    JSON.stringify({ register: register.meta, rulesBasis: stored.basis, ...report }, null, 2),
  );
  console.log(`\n  Written: ${outPath}`);
  console.log('  These are candidates to read about, not assessed fits.\n');
}

main();
