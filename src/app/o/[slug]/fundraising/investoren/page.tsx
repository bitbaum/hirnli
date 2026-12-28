import { requireOrgPage } from '@/lib/auth/require';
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
import { formatAmount, profileForRaise } from '@/lib/domain/raise-doors';
import { getRaises } from '@/lib/content/raises-source';

export const metadata: Metadata = {
  title: 'Investoren',
  description: 'Von Hand gepflegtes Register von Investoren, jede Angabe mit Quelle',
};

export const dynamic = 'force-dynamic';

export default async function InvestorenPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ vorhaben?: string }>;
}) {
  await requireOrgPage();
  const { slug } = await params;
  const { vorhaben } = await searchParams;
  const [investors, orgProfile, tenant, raises] = await Promise.all([
    getAllInvestors(),
    getRaiseProfile(),
    getTenant(),
    getRaises(),
  ]);

  // Investors take shares, so only Vorhaben that can take a share are offered.
  const equityRaises = raises.filter((r) => r.instruments.includes('equity'));
  const selected = equityRaises.find((r) => r.id === vorhaben) ?? null;
  const profile = orgProfile && selected ? profileForRaise(orgProfile, selected) : orgProfile;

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

      {equityRaises.length > 0 ? (
        <nav
          aria-label="Passung für ein Vorhaben"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="text-text-secondary">Passung berechnen für:</span>
          <Link
            href={workspacePath(slug, '/fundraising/investoren')}
            aria-current={selected ? undefined : 'page'}
            className={`rounded-full border px-3 py-1 ${selected ? 'border-border-default' : 'border-text-primary font-semibold'}`}
          >
            die Organisation
          </Link>
          {equityRaises.map((r) => (
            <Link
              key={r.id}
              href={workspacePath(
                slug,
                `/fundraising/investoren?vorhaben=${encodeURIComponent(r.id)}`,
              )}
              aria-current={selected?.id === r.id ? 'page' : undefined}
              className={`rounded-full border px-3 py-1 ${selected?.id === r.id ? 'border-text-primary font-semibold' : 'border-border-default'}`}
            >
              {r.title}
              {r.amount ? ` · ${formatAmount(r.amount)}` : ''}
            </Link>
          ))}
        </nav>
      ) : raises.length > 0 ? (
        <p className="mb-6 text-sm text-text-secondary">
          Keines Ihrer Vorhaben nimmt eine Beteiligung an. Investoren sind dafür nicht die
          Geldgeber.
        </p>
      ) : null}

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
                href={workspacePath(
                  slug,
                  `/fundraising/investoren/${investor.id}${selected ? `?vorhaben=${encodeURIComponent(selected.id)}` : ''}`,
                )}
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
