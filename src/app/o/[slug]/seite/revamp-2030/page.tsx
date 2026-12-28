/**
 * The preview of the old address for what is now `/vision`.
 *
 * On the organisation's own host that address answers with a redirect to
 * `/vision`. A re-export of that page would send a member out of the preview,
 * to a path the platform's host does not have, so this is the one preview
 * route that is not a re-export: the same move, inside the preview.
 */

import { requireOrgPage } from '@/lib/auth/require';
import { redirect } from 'next/navigation';
import { sitePreviewBase } from '@/lib/tenant/site-path-rule';

export default async function LegacyVisionPreview({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<never> {
  await requireOrgPage();
  const { slug } = await params;
  redirect(`${sitePreviewBase(slug)}/vision`);
}
