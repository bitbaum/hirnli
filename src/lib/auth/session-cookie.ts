/**
 * What the middleware can know about a caller: whether a session cookie came
 * with the request, and whether the request is for a workspace page.
 *
 * NOT authorisation. The middleware runs where the database cannot be read, so
 * it cannot tell a session from a made-up value, nor a member from a stranger.
 * A cookie being present only means the request is worth checking; the check
 * is `requireOrgPage()` in every page (./require.ts). This file exists so that
 * a request with no cookie at all, which could never pass that check, is turned
 * away before a page starts to render.
 *
 * Nothing is imported here: the middleware's runtime loads this file.
 */

/**
 * The session cookie, under both names it can have.
 *
 * AccountKit sets Better Auth's cookie prefix from `site.slug`, which is
 * `better-auth` here (./server.ts), and turns on secure cookies in production,
 * which adds `__Secure-`. A test reads the slug from that file, so a changed
 * prefix fails there and not as a sign-in loop on the live site.
 */
export const SESSION_COOKIE_NAMES = [
  '__Secure-better-auth.session_token',
  'better-auth.session_token',
] as const;

/** Where the workspace asks who is calling: the sign-in page, on any host. */
export const SIGN_IN_PATH = '/anmelden';

/** `/o/<slug>/api/…`: an organisation's data routes. */
const DATA_ROUTE = /^\/o\/[^/]+\/api(?:\/|$)/;

/**
 * A page of some organisation's workspace: everything under `/o/` but the data
 * routes. Those answer 401 themselves, in a form a script can read, and a
 * redirect to a sign-in page would be the wrong answer to one.
 */
export function isWorkspacePage(pathname: string): boolean {
  return pathname.startsWith('/o/') && !DATA_ROUTE.test(pathname);
}

/** True when a session cookie with any value came with the request. */
export function hasSessionCookie(read: (name: string) => string | undefined): boolean {
  return SESSION_COOKIE_NAMES.some((name) => Boolean(read(name)));
}
