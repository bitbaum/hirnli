/**
 * The preview in the workspace shows the public pages themselves.
 *
 * Every page of an organisation's public site (`src/app/(tenant)`) is also
 * reachable for its members at `/o/<slug>/seite/…`: the public page itself,
 * behind `membersOnly` (src/lib/auth/require.ts). Until 2026-12-28 the preview
 * was a bare re-export, which ran the page for anyone who asked, and in the
 * workspace a page reads whichever organisation the URL names.
 *
 * These are source tests on purpose: the failures they guard against are a
 * file that is missing (a public page added later, with no preview), a copy
 * that drifts from the page it copies, and a link in the tools that leads to a
 * path the platform's host does not have.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const PUBLIC_DIR = 'src/app/(tenant)';
const PREVIEW_DIR = 'src/app/o/[slug]/seite';

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const publicPages = files(PUBLIC_DIR).filter((f) => /(^|\/)page\.tsx$/.test(f));
const previewFiles = files(PREVIEW_DIR);

/** Comments removed, so prose about markup is not mistaken for markup. */
const code = (source: string) =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .trim();

/** A public page that only sends an old address on has nothing to re-export. */
const isRedirectOnly = (source: string) => /\bpermanentRedirect\(/.test(source);

/** JSX: a closing tag, a self-closing one, or a fragment. */
const MARKUP = /<\/[A-Za-z]|\/>|<>/;

/** A file that is one re-export and nothing else: a loading screen. */
const RE_EXPORT = /^export \{ ([\w, ]+) \} from '(@\/app\/\(tenant\)\/[\w\-/]+)';$/;

/**
 * A preview page: the public page, imported and handed to `membersOnly`, with
 * whatever else the public page exports for Next passed on. Returns the file
 * it is the preview of and the names it passes on, or null for any other shape.
 */
function previewOf(source: string): { from: string; names: string[] } | null {
  const lines = source.split('\n').filter((line) => line.trim() !== '');
  const page =
    /^import Page(, \{ generateMetadata as publicMetadata \})? from '(@\/app\/\(tenant\)\/[\w\-/]+)';$/.exec(
      lines[0] ?? '',
    );
  if (!page) return null;
  const from = page[2];
  const names = ['default'];
  const rest = lines.slice(1);

  const guard = page[1]
    ? "import { membersOnly, membersOnlyMetadata } from '@/lib/auth/require';"
    : "import { membersOnly } from '@/lib/auth/require';";
  if (rest.shift() !== guard) return null;

  if (page[1]) {
    if (rest.shift() !== 'export const generateMetadata = membersOnlyMetadata(publicMetadata);') {
      return null;
    }
    names.push('generateMetadata');
  }
  const passed = /^export \{ ([\w, ]+) \} from '([^']+)';$/.exec(rest[0] ?? '');
  if (passed) {
    if (passed[2] !== from) return null;
    names.push(...passed[1].split(',').map((n) => n.trim()));
    rest.shift();
  }
  if (rest.shift() !== 'export default membersOnly(Page);') return null;
  return rest.length === 0 ? { from, names } : null;
}

describe('every public page has a preview', () => {
  it('finds the pages it is meant to check', () => {
    expect(publicPages.length).toBeGreaterThan(10);
  });

  for (const page of publicPages) {
    const route = relative(PUBLIC_DIR, page);

    it(`${route} is shown under the preview, to members only`, () => {
      const counterpart = join(PREVIEW_DIR, route);
      expect(existsSync(counterpart), `missing ${counterpart}`).toBe(true);

      const original = readFileSync(page, 'utf-8');
      const preview = code(readFileSync(counterpart, 'utf-8'));

      if (isRedirectOnly(original)) {
        // The same move, kept inside the preview.
        expect(preview).toMatch(/redirect\(`\$\{sitePreviewBase\(slug\)\}\/[\w-]+`\)/);
        expect(preview).not.toMatch(MARKUP);
        return;
      }

      const shown = previewOf(preview);
      expect(
        shown,
        `${counterpart} must be the public page behind membersOnly and nothing else`,
      ).not.toBeNull();
      const { names: exported, from } = shown!;
      expect(`src/${from.slice(2)}.tsx`).toBe(page);

      // Whatever the page exports for Next, the preview passes on; a title
      // that names the organisation, behind the same check as the page.
      expect(exported).toContain('default');
      for (const name of ['generateMetadata', 'metadata', 'dynamic', 'revalidate']) {
        const has = new RegExp(`^export (?:async )?(?:function|const) ${name}\\b`, 'm').test(
          original,
        );
        expect(exported.includes(name), `${counterpart}: ${name}`).toBe(has);
      }
    });
  }

  it('no public page takes params the preview would answer differently', () => {
    // The workspace route adds `slug` to params. A public page that starts
    // reading params or searchParams needs its preview looked at by a person.
    for (const page of publicPages) {
      const source = code(readFileSync(page, 'utf-8'));
      expect(source, page).not.toMatch(/\b(?:params|searchParams)\b/);
    }
  });
});

describe('the preview holds no pages of its own', () => {
  it('finds the preview', () => {
    expect(previewFiles).toContain(join(PREVIEW_DIR, 'layout.tsx'));
    expect(previewFiles.length).toBeGreaterThan(10);
  });

  it('every file but the layout shows a public file, or the old address', () => {
    for (const file of previewFiles) {
      if (file === join(PREVIEW_DIR, 'layout.tsx')) continue;
      const source = code(readFileSync(file, 'utf-8'));
      // No markup: nothing is drawn here that the public page does not draw.
      expect(source, file).not.toMatch(MARKUP);

      // A page is the public page behind membersOnly. Only a loading screen,
      // which reads nothing, is still passed on as it is.
      const isPage = /(^|\/)page\.tsx$/.test(file);
      const from = isPage ? previewOf(source)?.from : RE_EXPORT.exec(source)?.[2];
      if (from) {
        const original = `src/${from.slice(2)}.tsx`;
        expect(existsSync(original), `${file} re-exports a file that is gone`).toBe(true);
        expect(relative(PREVIEW_DIR, file)).toBe(relative(PUBLIC_DIR, original));
        continue;
      }
      const original = join(PUBLIC_DIR, relative(PREVIEW_DIR, file));
      expect(
        existsSync(original) && isRedirectOnly(readFileSync(original, 'utf-8')),
        `${file} is neither a public file shown here nor the preview of a redirect`,
      ).toBe(true);
    }
  });

  it('the preview is not offered to search engines', () => {
    const layout = readFileSync(join(PREVIEW_DIR, 'layout.tsx'), 'utf-8');
    expect(layout).toMatch(/robots: \{ index: false/);
    expect(readFileSync('src/app/robots.ts', 'utf-8')).toMatch(/'\/o\/'/);
  });

  it('the preview lists its pages from the public menu’s own source', () => {
    const nav = readFileSync('src/components/layout/SitePreviewNav.tsx', 'utf-8');
    expect(nav).toMatch(/useNavStructure\(/);
    expect(nav).toMatch(/navGroupsFor\(/);
    const layout = readFileSync(join(PREVIEW_DIR, 'layout.tsx'), 'utf-8');
    expect(layout).toMatch(/unauthoredRoutes\(\)/);
    // The workspace has its own header and footer.
    expect(code(layout)).not.toMatch(/<(?:Nav|Footer)\b/);
  });

  it('the workspace gives every page below it the preview as link base', () => {
    const layout = readFileSync('src/app/o/[slug]/layout.tsx', 'utf-8');
    expect(layout).toMatch(/<SiteBaseProvider\s+base=\{sitePreviewBase\(access\.orgSlug\)\}/);
    expect(layout).toMatch(/workspaceSlug=\{access\.orgSlug\}/);
  });
});

describe('the tools link to the preview, not to a bare path', () => {
  /** First segments of the public site's pages, read from the directory. */
  const showcase = readdirSync(PUBLIC_DIR).filter(
    (name) =>
      statSync(join(PUBLIC_DIR, name)).isDirectory() &&
      existsSync(join(PUBLIC_DIR, name, 'page.tsx')),
  );

  /** Elements that resolve the href for where they are shown. */
  const RESOLVING = ['SiteLink', 'Button'];

  const TOOL_DIRS = [
    'src/app/o/[slug]/fundraising',
    'src/components/fundraising',
    'src/components/foundation',
    'src/components/gesuch',
    'src/components/hub',
  ];

  /** `<Tag … href="/wirkung"`, `href={'/wirkung#x'}`, `href={`/wirkung`}`. */
  const bareHref = () =>
    new RegExp(
      `<([A-Za-z][\\w.]*)\\b[^<>]*?\\shref=\\{?["'\`]/(?:${showcase.join('|')})(?=["'\`#?/])`,
      'g',
    );

  it('knows the pages and the folders it checks', () => {
    expect(showcase).toEqual(expect.arrayContaining(['wirkung', 'finanzen', 'vision']));
    for (const dir of TOOL_DIRS) expect(existsSync(dir), dir).toBe(true);
    // The pattern finds what it is looking for.
    expect('<Link className="x" href="/wirkung">'.match(bareHref())).toHaveLength(1);
    expect("<a href={'/finanzen#tabelle'}>".match(bareHref())).toHaveLength(1);
    expect('<Link href={`${base}/fundraising`}>'.match(bareHref())).toBeNull();
  });

  it('no bare public-page href is handed straight to a link', () => {
    const offenders: string[] = [];
    for (const file of TOOL_DIRS.flatMap(files).filter((f) => /\.tsx$/.test(f))) {
      const source = readFileSync(file, 'utf-8');
      for (const match of source.matchAll(bareHref())) {
        if (!RESOLVING.includes(match[1])) offenders.push(`${file}: <${match[1]} href`);
      }
    }
    expect(offenders, 'use SiteLink (or Button), which lead to the preview').toEqual([]);
  });

  it('SiteLink and Button resolve the href they are given', () => {
    expect(readFileSync('src/components/layout/SiteLink.tsx', 'utf-8')).toMatch(
      /href=\{sitePath\(href\)\}/,
    );
    expect(readFileSync('src/components/ui/Button.tsx', 'utf-8')).toMatch(
      /sitePath\(hrefAsWritten\)/,
    );
  });
});
