#!/usr/bin/env tsx
/**
 * Re-read every page a programme row cites and check its quote is still there.
 *
 * Programme rules change: a deadline passes, a programme period ends, a page
 * moves. A row whose sentence is no longer on its page is a lead, not a fact,
 * until somebody reads it again. Reads public pages only; writes nothing.
 *
 * Usage:
 *   pnpm exec tsx scripts/programme-verify.ts data/programmes/seed-2026-12-01.json
 *
 * Exit code 1 when any quote is missing or a page does not answer.
 */

import * as fs from 'fs';
import { programmeSeedFileSchema, type Programme } from '../src/lib/schemas/programme';

const FIELDS = ['funds', 'whoMayApply', 'amount', 'ownContribution', 'deadlines'] as const;

/** Page text as a reader sees it: tags out, entities and odd spaces normalised. */
export function pageText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&rsquo;|’/g, "'")
    .replace(/[  ]/g, ' ')
    .replace(/‑/g, '-')
    .replace(/\s+/g, ' ');
}

async function main() {
  const file = process.argv.slice(2).find((a) => a.endsWith('.json'));
  if (!file) {
    console.error('Usage: tsx scripts/programme-verify.ts <file.json>');
    process.exit(1);
  }
  const { programmes } = programmeSeedFileSchema.parse(JSON.parse(fs.readFileSync(file, 'utf-8')));

  const pages = new Map<string, string | null>();
  let failures = 0;
  for (const p of programmes as Programme[]) {
    for (const field of FIELDS) {
      const fact = p[field];
      if (!fact?.quote) continue;
      if (!pages.has(fact.sourceUrl)) {
        const res = await fetch(fact.sourceUrl).catch(() => null);
        pages.set(fact.sourceUrl, res?.ok ? pageText(await res.text()) : null);
      }
      const text = pages.get(fact.sourceUrl);
      const ok = text !== null && text !== undefined && text.includes(pageText(fact.quote));
      if (!ok) failures++;
      console.log(
        `${ok ? 'ok  ' : 'MISS'} ${p.id} ${field}${text === null ? ' (page did not answer)' : ''}`,
      );
    }
  }
  console.log(
    `\n${failures === 0 ? 'Every quote is on its page.' : `${failures} quote(s) not found.`}`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

if (process.argv[1]?.endsWith('programme-verify.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
