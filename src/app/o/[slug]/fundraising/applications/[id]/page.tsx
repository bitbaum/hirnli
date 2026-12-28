/**
 * One application, for a member of the organisation.
 *
 * The form itself runs in the browser (ApplicationDetailClient) and reads
 * through the data routes, which ask who is calling. This file is the page so
 * that the same question is asked before anything is sent at all.
 */

import { requireOrgPage } from '@/lib/auth/require';
import ApplicationDetailClient from './ApplicationDetailClient';

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await requireOrgPage();
  return <ApplicationDetailClient params={params} />;
}
