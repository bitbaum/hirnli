import { requireOrgPage } from '@/lib/auth/require';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import FoundationListClient from './FoundationListClient';
import { PageLoadingSpinner } from '@/components/ui/LoadingState';
import { getAllFoundations } from '@/lib/db/foundations-repo';
import { getTenant } from '@/lib/tenant/resolve';
import { LegalStandingNotice } from '@/components/foundation/LegalStandingNotice';

export const metadata: Metadata = {
  title: 'Stiftungen-Übersicht',
  description: 'Alle Förderstiftungen mit Deadlines und Fit-Analyse',
};

export default async function StiftungenPage() {
  await requireOrgPage();
  const [foundations, tenant] = await Promise.all([getAllFoundations(), getTenant()]);
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <LegalStandingNotice tenant={tenant} only="tax-exempt-grants" />
      <FoundationListClient foundations={foundations} />
    </Suspense>
  );
}
