/**
 * A workspace page is rendered per request, never pre-generated.
 *
 * Everything under /o/<slug>/ reads the organisation from the request. A page
 * that also exports generateStaticParams is pre-generated at build time, and
 * then fails on every request with DYNAMIC_SERVER_USAGE. That is how all
 * template pages answered 500 from 2026-11-30 until 2026-12-01: the list page
 * linking to them stayed green, so nothing noticed.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pages(p);
    return name === 'page.tsx' ? [p] : [];
  });
}

describe('workspace pages', () => {
  const files = pages('src/app/o/[slug]');

  it('finds them', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it('none is pre-generated', () => {
    const offenders = files.filter((f) =>
      /export (async )?function generateStaticParams|export const generateStaticParams/.test(
        readFileSync(f, 'utf-8'),
      ),
    );
    expect(offenders).toEqual([]);
  });
});

describe('one main landmark per page', () => {
  it('pages inside a layout that has <main> do not open another', () => {
    for (const area of ['src/app/(platform)', 'src/app/o/[slug]']) {
      const offenders = pages(area).filter((f) => /<main[\s>]/.test(readFileSync(f, 'utf-8')));
      expect(offenders, area).toEqual([]);
    }
  });
});
