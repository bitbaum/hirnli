'use client';

/**
 * Links into the workspace, for client components.
 *
 * The tools live at `/o/<slug>/…`; the slug is in the route params of every
 * page that renders them. A component rendered outside a workspace page has no
 * organisation to link into, so the hook throws rather than guess one.
 */

import { useCallback } from 'react';
import { useParams } from 'next/navigation';

export function useWorkspacePath(): (path: string) => string {
  const params = useParams();
  const slug = params?.slug;
  if (typeof slug !== 'string' || !slug) {
    throw new Error(
      'useWorkspacePath() outside a workspace page (/o/<slug>/…). There is no ' +
        'organisation to link into, and falling back to another would be wrong.',
    );
  }
  return useCallback((path: string) => `/o/${slug}${path}`, [slug]);
}
