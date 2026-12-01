/**
 * Where a link on an organisation's public pages leads.
 *
 * The public ("showcase") pages are served in two places: on the
 * organisation's own host, at `/wirkung`, and inside the workspace as a
 * preview for its members, at `/o/<slug>/seite/wirkung`. The pages and their
 * data files name each other with bare paths (`/finanzen`), which is right on
 * the organisation's host and leads nowhere on the platform's.
 *
 * This is the one rule that turns a bare path into the right one for where
 * the page is being shown. It is pure, so server components and tests use it
 * directly; client components reach it through `useSitePath()`
 * (./site-path.tsx) or `SiteLink` (src/components/layout/SiteLink.tsx).
 *
 * Nothing here guesses an organisation. Without a base a showcase path stays
 * bare, and without a workspace slug a tool path stays as written (the
 * organisation's own host redirects it, src/app/fundraising).
 */

/**
 * First path segments that are NOT an organisation's showcase: the platform's
 * own pages (`src/app/(platform)`), the workspace, data routes, share links,
 * and static files. A test holds the platform part of this list to the
 * directory, so a platform page added later is not sent into the preview.
 */
export const NON_SHOWCASE_SEGMENTS: readonly string[] = [
  // src/app/(platform)
  'anmelden',
  'blog',
  'changelog',
  'einladung',
  'konto',
  'organisation-erstellen',
  'plattform',
  'registrieren',
  'roadmap',
  'start',
  // the workspace, data routes, Next internals
  'o',
  'api',
  '_next',
  // public/
  'documents',
  'app-icons',
];

/** Share links: `src/app/(share)/gesuch/share/[token]`. */
const SHARE_PREFIX = '/gesuch/share';
/** The tools' old address on an organisation's own host. */
const TOOLS_PREFIX = '/fundraising';

export interface SitePathContext {
  /** `''` on the organisation's own host, `/o/<slug>/seite` in the preview. */
  base?: string;
  /** The organisation whose workspace this is rendered in, when there is one. */
  workspaceSlug?: string | null;
}

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** The path without query or hash. */
function pathOf(href: string): string {
  const end = href.search(/[?#]/);
  return end === -1 ? href : href.slice(0, end);
}

/** `/fundraising` or below: a tool page, which lives in the workspace. */
export function isToolPath(href: string): boolean {
  return href.startsWith('/') && isUnder(pathOf(href), TOOLS_PREFIX);
}

/** A page of the organisation's public site: `/`, `/wirkung`, `/strategie#x`. */
export function isShowcasePath(href: string): boolean {
  // In-site only: not `https://…`, `mailto:`, `#anchor`, nor `//host/…`.
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const path = pathOf(href);
  if (isUnder(path, TOOLS_PREFIX) || isUnder(path, SHARE_PREFIX)) return false;
  const segments = path.split('/').filter(Boolean);
  if (NON_SHOWCASE_SEGMENTS.includes(segments[0] ?? '')) return false;
  // A file (`/favicon.ico`, `/bericht.pdf`) is served as it is, from one place.
  if (segments.length > 0 && segments[segments.length - 1].includes('.')) return false;
  return true;
}

/**
 * The href to render.
 *
 *   showcase path   → `${base}${href}`           (`''` leaves it untouched)
 *   /fundraising/…  → `/o/<slug>/fundraising/…`  when the workspace is known
 *   anything else   → unchanged
 */
export function resolveSiteHref(href: string, { base = '', workspaceSlug }: SitePathContext = {}) {
  if (isToolPath(href)) {
    return workspaceSlug ? `/o/${workspaceSlug}${href}` : href;
  }
  if (!base || !isShowcasePath(href)) return href;
  // The site's root is the base itself: `/o/<slug>/seite`, not `…/seite/`.
  return pathOf(href) === '/' ? `${base}${href.slice(1)}` : `${base}${href}`;
}

/** `/o/<slug>/seite`: where an organisation's members preview its public pages. */
export function sitePreviewBase(slug: string): string {
  if (!slug) throw new Error('sitePreviewBase() needs the organisation slug.');
  return `/o/${slug}/seite`;
}
