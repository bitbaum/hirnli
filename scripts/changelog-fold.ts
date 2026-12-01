#!/usr/bin/env tsx
/**
 * Fold every changes/*.md fragment into CHANGELOG.md and delete the fragments.
 * Run in the one batched pull request that edits CHANGELOG.md (changes/README.md).
 *
 *   pnpm run changelog:fold            # shows what it would do
 *   pnpm run changelog:fold -- --write
 */

import * as fs from 'fs';
import * as path from 'path';
import { fold, parseFragment, type Fragment } from './lib/changelog-fragments';

const DIR = 'changes';
const write = process.argv.includes('--write');
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'README.md');

const fragments: Fragment[] = [];
for (const file of files) {
  const parsed = parseFragment(file, fs.readFileSync(path.join(DIR, file), 'utf-8'));
  if (typeof parsed === 'string') {
    console.error(parsed);
    process.exit(1);
  }
  fragments.push(parsed);
}
if (fragments.length === 0) {
  console.log('No fragments to fold.');
  process.exit(0);
}

const next = fold(fs.readFileSync('CHANGELOG.md', 'utf-8'), fragments);
for (const f of fragments) console.log(`  ${f.date} ${f.kind.padEnd(8)} ${f.file}`);
if (!write) {
  console.log('\nDRY RUN. Pass --write to fold and delete the fragments.');
  process.exit(0);
}
fs.writeFileSync('CHANGELOG.md', next);
for (const f of fragments) fs.unlinkSync(path.join(DIR, f.file));
console.log(`\nFolded ${fragments.length} fragment(s) into CHANGELOG.md.`);
