import { requireOrgPage } from '@/lib/auth/require';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import FundraisingClient from './FundraisingClient';
import { PROJECT_YEAR_RANGE } from './data';
import { PageLoadingSpinner } from '@/components/ui/LoadingState';
import { getAllFoundations } from '@/lib/db/foundations-repo';
import { ownsCodeContent } from '@/lib/content/page-content';

export const metadata: Metadata = {
  title: `Fundraising Plan ${PROJECT_YEAR_RANGE}`,
  description: '3-Jahres-Fundraising-Plan zur Realisierung der Vision 2030',
};

export default async function FundraisingPage() {
  await requireOrgPage();
  const [foundations, ownsContent] = await Promise.all([
    getAllFoundations(),
    ownsCodeContent('fundraising'),
  ]);
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <FundraisingClient foundations={foundations} ownsContent={ownsContent} />
    </Suspense>
  );
}
