/**
 * Paths inside the workspace, `/o/<slug>/…`.
 *
 * An organisation's tools and its data routes live under the organisation's
 * slug on the platform's host: one account, many organisations, the choice in
 * the URL. Every link into the tools and every data URL is built here, so the
 * shape of a workspace URL has one definition.
 *
 * Nothing in this file falls back to an organisation. A missing slug throws:
 * a link or a request that quietly went to some other organisation would show
 * one customer another's data.
 */

/** The same slug rule the server uses (`workspaceSlug()` in ./resolve.ts). */
const WORKSPACE_PATH = /^\/o\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/|$)/;

/** `/o/<slug>`: the root of one organisation's workspace. */
export function workspaceBase(slug: string): string {
  if (!slug) throw new Error('workspaceBase() needs the organisation slug.');
  return `/o/${slug}`;
}

/** A page or route inside one organisation's workspace. `path` starts with `/`. */
export function workspacePath(slug: string, path: string): string {
  return `${workspaceBase(slug)}${path}`;
}

/**
 * `/o/<slug>` for the BROWSER, read from the address bar.
 *
 * The typed data clients (src/lib/api) call the workspace routes of the
 * organisation the person is looking at. Server code must not call this: it
 * takes the slug as a parameter instead.
 */
export function workspaceApiBase(): string {
  if (typeof window === 'undefined') {
    throw new Error(
      'workspaceApiBase() is for the browser. Server code passes the organisation slug explicitly.',
    );
  }
  const match = WORKSPACE_PATH.exec(window.location.pathname);
  if (!match) {
    throw new Error(
      `No workspace in the URL "${window.location.pathname}": data routes live under /o/<slug>/api.`,
    );
  }
  return `/o/${match[1]}`;
}
