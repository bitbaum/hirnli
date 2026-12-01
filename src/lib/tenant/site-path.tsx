'use client';

/**
 * Links between an organisation's public pages, wherever they are shown.
 *
 * The rule is in ./site-path-rule.ts; this is how a client component learns
 * where it is. On the organisation's own host nothing provides a base, the
 * default is `''`, and every href is rendered exactly as written. In the
 * workspace (`src/app/o/[slug]/layout.tsx`) the base is `/o/<slug>/seite`, so
 * the same pages link to each other inside the preview, and the tools link to
 * the preview rather than to a path the platform's host does not have.
 */

import { createContext, useCallback, useContext, useMemo } from 'react';
import { resolveSiteHref, type SitePathContext } from './site-path-rule';

const SiteBaseContext = createContext<Required<SitePathContext>>({ base: '', workspaceSlug: null });

export function SiteBaseProvider({
  base,
  workspaceSlug = null,
  children,
}: {
  base: string;
  workspaceSlug?: string | null;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ base, workspaceSlug }), [base, workspaceSlug]);
  return <SiteBaseContext.Provider value={value}>{children}</SiteBaseContext.Provider>;
}

/** Turns an href as written (`/finanzen`) into the one to render here. */
export function useSitePath(): (href: string) => string {
  const { base, workspaceSlug } = useContext(SiteBaseContext);
  return useCallback(
    (href: string) => resolveSiteHref(href, { base, workspaceSlug }),
    [base, workspaceSlug],
  );
}
