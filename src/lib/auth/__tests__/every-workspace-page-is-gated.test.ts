/**
 * Every page of the workspace asks who is calling before it reads anything.
 *
 * From 2026-11-30 to 2026-12-28 the only check in front of the pages under
 * `/o/<slug>/` was in the workspace's layout. A layout does not gate its
 * pages: Next renders the page beside the layout, so the layout's redirect went
 * out with the page's own output in the same response. A signed-out visitor got
 * the redirect and the content.
 *
 * So each page starts with `requireOrgPage()` itself, and so does its
 * `generateMetadata`, whose title can name the organisation. This test reads
 * every page file and refuses one that does not. It is a source test on
 * purpose, like the one for data routes beside it: the failure it guards
 * against is a line that is missing.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const WORKSPACE = 'src/app/o/[slug]';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const all = files(WORKSPACE);
const named = (name: string) => all.filter((f) => f.endsWith(`/${name}`));
const pages = named('page.tsx');

/** Comments removed, so prose about the guard is not mistaken for the guard. */
const code = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const read = (file: string) => code(readFileSync(file, 'utf-8'));

/** `(…)` of a declaration, with one level of brackets inside, and a return type. */
const SIGNATURE = String.raw`\((?:[^()]|\([^()]*\))*\)(?:: [^{\n]+)? \{`;
/** The guard as the first statement: alone, or keeping what it returns. */
const GUARD_FIRST = String.raw`\s*(?:const \w+ = )?await requireOrgPage\(\);`;

const PAGE_GUARDED = new RegExp(
  `^export default async function \\w+${SIGNATURE}${GUARD_FIRST}`,
  'm',
);
const METADATA_GUARDED = new RegExp(
  `^export async function generateMetadata${SIGNATURE}${GUARD_FIRST}`,
  'm',
);

/** A page written for somewhere else, wrapped (see `membersOnly`). */
const PAGE_WRAPPED = /^export default membersOnly\(\w+\);$/m;
const METADATA_WRAPPED = /^export const generateMetadata = membersOnlyMetadata\(\w+\);$/m;

describe('every workspace page is gated', () => {
  it('finds the pages it is meant to check', () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it('the patterns find what they look for, and nothing less', () => {
    const guarded = [
      'export default async function A() {\n  await requireOrgPage();',
      'export default async function A({ params }: { params: Promise<{ slug: string }> }) {\n  const access = await requireOrgPage();',
      'export default async function A({\n  params,\n}: {\n  params: Promise<{ slug: string }>;\n}): Promise<never> {\n  await requireOrgPage();',
    ];
    for (const source of guarded) expect(source).toMatch(PAGE_GUARDED);

    const open = [
      // The guard after a read.
      'export default async function A() {\n  const rows = await load();\n  await requireOrgPage();',
      // After the address is read: harmless, but the rule is "first".
      'export default async function A({ params }: P) {\n  const { slug } = await params;\n  await requireOrgPage();',
      // Not awaited: the page would go on.
      'export default async function A() {\n  requireOrgPage();',
      // Not async: nothing can be awaited.
      'export default function A() {\n  return null;',
    ];
    for (const source of open) expect(source).not.toMatch(PAGE_GUARDED);
  });

  it('no page runs in the browser', () => {
    // A client page cannot ask. Its part that runs in the browser goes into a
    // component of its own, and the page asks before rendering it.
    const offenders = pages.filter((f) => /^['"]use client['"]/m.test(read(f)));
    expect(offenders).toEqual([]);
  });

  it('no page passes on another file’s page or metadata unguarded', () => {
    // `export { default } from …` runs that page for anyone who asks.
    const offenders = pages.filter((f) =>
      /^export \*|^export \{[^}]*\b(?:default|generateMetadata)\b[^}]*\} from/m.test(read(f)),
    );
    expect(offenders).toEqual([]);
  });

  for (const page of pages) {
    it(`${page.slice(WORKSPACE.length + 1)} asks first`, () => {
      const source = read(page);

      expect(
        PAGE_GUARDED.test(source) || PAGE_WRAPPED.test(source),
        'the page’s first statement must be `await requireOrgPage();`',
      ).toBe(true);

      if (/\bgenerateMetadata\b/.test(source)) {
        expect(
          METADATA_GUARDED.test(source) || METADATA_WRAPPED.test(source),
          'generateMetadata’s first statement must be `await requireOrgPage();`',
        ).toBe(true);
      }
      if (PAGE_WRAPPED.test(source) || METADATA_WRAPPED.test(source)) {
        expect(source).toMatch(
          /import \{[^}]*\bmembersOnly\b[^}]*\} from '@\/lib\/auth\/require';/,
        );
      }
    });
  }
});

describe('nothing else under the workspace renders unasked', () => {
  it('the layouts are the two that are known, and each asks before it reads', () => {
    expect(named('layout.tsx').sort()).toEqual(
      [join(WORKSPACE, 'layout.tsx'), join(WORKSPACE, 'seite/layout.tsx')].sort(),
    );

    // The workspace layout draws the organisation's name and menu.
    const workspace = read(join(WORKSPACE, 'layout.tsx'));
    const asks = workspace.indexOf('const access = await getOrgAccess(slug);');
    expect(asks).toBeGreaterThan(-1);
    expect(workspace).toMatch(/if \(!access\) redirect\(/);
    for (const reads of ['getMyOrganizations()', 'getTenantById(', 'getTenantBranding()']) {
      expect(workspace.indexOf(reads), reads).toBeGreaterThan(asks);
    }

    const preview = read(join(WORKSPACE, 'seite/layout.tsx'));
    expect(preview).toMatch(
      new RegExp(`^export default async function \\w+${SIGNATURE}${GUARD_FIRST}`, 'm'),
    );
  });

  it('a loading screen reads nothing', () => {
    // It is sent before the page has asked anybody anything.
    const loading = named('loading.tsx');
    expect(loading.length).toBeGreaterThan(0);
    for (const file of loading) {
      let source = read(file);
      const from = /^export \{ default \} from '@\/([^']+)';$/m.exec(source);
      if (from) source = read(`src/${from[1]}.tsx`);
      expect(source, file).not.toMatch(/\basync\b|\bawait\b/);
      expect(source, file).not.toMatch(/from '@\/lib\/(?:db|tenant|content|auth)\//);
    }
  });

  it('there is no other way in for a file to render', () => {
    // A template, a parallel or intercepting route, or a default slot would
    // render beside the pages, and this test does not read them.
    const special = all.filter(
      (f) =>
        /\/(?:template|default|not-found|global-error)\.tsx$/.test(f) ||
        dirname(f)
          .split('/')
          .some((part) => part.startsWith('@') || /^\(\.+\)/.test(part)),
    );
    expect(special).toEqual([]);
  });

  it('the page title names the organisation only to a member', () => {
    // The root layout's metadata runs for every address, the workspace's too.
    const root = read('src/app/layout.tsx');
    expect(root).toMatch(
      /const slug = await workspaceSlug\(\);\s*const tenant = slug && !\(await getOrgAccess\(slug\)\) \? null : await getTenantOrNull\(\);/,
    );
    expect(root.match(/getTenantOrNull\(\)/g)).toHaveLength(1);
  });
});
