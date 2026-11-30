/**
 * The tools moved to the workspace.
 *
 * An organisation's own host serves its public site only. Its tools live at
 * `/o/<slug>/fundraising/…` on the platform's host, where one person signs in
 * once and works for every organisation they belong to. Old links and
 * bookmarks to `/fundraising/…` on this host are sent there; the workspace
 * asks for sign-in and membership.
 */

import { notFound, redirect } from 'next/navigation';
import { getHostOrgIdAnyVisibility } from '@/lib/tenant/resolve';
import { PLATFORM_HOST } from '@/lib/tenant/registry';

export default async function FundraisingMovedPage({
  params,
}: {
  params: Promise<{ rest?: string[] }>;
}) {
  const { rest = [] } = await params;
  // Private or public alike: a private organisation's members have the same
  // old bookmarks, and the workspace decides who gets in.
  const orgId = await getHostOrgIdAnyVisibility();
  if (!orgId) notFound();
  redirect(
    `https://${PLATFORM_HOST}/o/${orgId}/fundraising/${rest.map(encodeURIComponent).join('/')}`,
  );
}
