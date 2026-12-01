import type { Metadata } from 'next';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import Callout from '@/components/ui/Callout';
import EmptyState from '@/components/ui/EmptyState';
import { fitLine } from '@/components/investor/FitSummary';
import { workspacePath } from '@/lib/tenant/workspace-path';
import { getTenant } from '@/lib/tenant/resolve';
import { LegalStandingNotice } from '@/components/foundation/LegalStandingNotice';
import { getAllInvestors, getRaiseProfile } from '@/lib/db/investors-repo';
import { compareFit, computeInvestorFit, STAGE_LABELS } from '@/lib/domain/investor-fit';

export const metadata: Metadata = {
  title: 'Investoren',
  description: 'Von Hand gepflegtes Register von Investoren, jede Angabe mit Quelle',
};

export const dynamic = 'force-dynamic';

export default async function InvestorenPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [investors, profile, tenant] = await Promise.all([
    getAllInvestors(),
    getRaiseProfile(),
    getTenant(),
  ]);

  const rows = investors
    .map((investor) => ({ investor, fit: profile ? computeInvestorFit(investor, profile) : null }))
    .sort((a, b) =>
      a.fit && b.fit
        ? compareFit(a.fit, b.fit) || a.investor.name.localeCompare(b.investor.name)
        : a.investor.name.localeCompare(b.investor.name),
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-0">
      <PageHeader
        title="Investoren"
        subtitle="Von Hand gepflegtes Register. Jede Angabe trägt die Seite, auf der sie gelesen wurde, und das Datum. Hirnli schreibt keinen Investor an."
      />

      <LegalStandingNotice tenant={tenant} only="equity" />

      {!profile && (
        <Callout color="warning" className="mb-6">
          Für diese Organisation ist nicht erfasst, was sie sucht (Phase, Sektor, Sitz, Betrag).
          Ohne diese Angaben wird keine Passung berechnet; die Liste ist nach Namen geordnet.
        </Callout>
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="Noch keine Investoren im Register"
          description="Das Register wird aus einer geprüften Liste importiert."
          action={{
            label: 'Zu den Stiftungen',
            href: workspacePath(slug, '/fundraising/stiftungen'),
          }}
        />
      ) : (
        <ul className="overflow-hidden rounded-xl border border-border-default">
          {rows.map(({ investor, fit }) => (
            <li key={investor.id} className="border-b border-border-default last:border-b-0">
              <Link
                href={workspacePath(slug, `/fundraising/investoren/${investor.id}`)}
                className="flex min-h-11 flex-col gap-1 px-4 py-4 transition-standard hover:bg-surface-raised sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="heading-item">{investor.name}</p>
                  <p className="text-sm text-text-secondary">
                    {investor.stages
                      ? investor.stages.value.map((s) => STAGE_LABELS[s]).join(', ')
                      : 'Phasen nicht belegt'}
                    {investor.geography ? ` · ${investor.geography.value.stated}` : ''}
                  </p>
                </div>
                <p className="text-sm text-text-muted sm:shrink-0 sm:text-right">
                  {fit ? fitLine(fit) : 'Passung nicht berechnet'}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
