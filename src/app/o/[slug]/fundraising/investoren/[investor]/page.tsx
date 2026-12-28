import { requireOrgPage } from '@/lib/auth/require';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import Callout from '@/components/ui/Callout';
import FitSummary from '@/components/investor/FitSummary';
import PrintButton from '@/components/investor/PrintButton';
import { SourcedFact, SourceNote } from '@/components/investor/SourcedFact';
import { getInvestorBySlug, getRaiseProfile } from '@/lib/db/investors-repo';
import { formatRange, REGION_LABELS, STAGE_LABELS } from '@/lib/domain/investor-fit';
import { composeInvestorMemo } from '@/lib/domain/investor-memo';
import { profileForRaise } from '@/lib/domain/raise-doors';
import { getRaises } from '@/lib/content/raises-source';
import { getTenant } from '@/lib/tenant/resolve';
import { workspacePath } from '@/lib/tenant/workspace-path';
import { formatDateCH } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string; investor: string }>;
  searchParams: Promise<{ vorhaben?: string }>;
}

const KIND_LABELS = {
  'venture-capital': 'Venture-Capital-Gesellschaft',
  'angel-network': 'Business-Angel-Netzwerk',
  'private-equity': 'Private-Equity-Gesellschaft',
  'corporate-venture': 'Corporate Venture',
  'family-office': 'Family Office',
  accelerator: 'Accelerator',
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireOrgPage();
  const { investor: investorSlug } = await params;
  const investor = await getInvestorBySlug(investorSlug);
  return { title: investor ? investor.name : 'Investor nicht gefunden' };
}

export default async function InvestorDetailPage({ params, searchParams }: Props) {
  await requireOrgPage();
  const { slug, investor: investorSlug } = await params;
  const { vorhaben } = await searchParams;
  const [investor, orgProfile, tenant, raises] = await Promise.all([
    getInvestorBySlug(investorSlug),
    getRaiseProfile(),
    getTenant(),
    getRaises(),
  ]);
  if (!investor) notFound();

  // The match and the memo for one Vorhaben, when one was chosen on the list.
  const selected =
    raises.find((r) => r.id === vorhaben && r.instruments.includes('equity')) ?? null;
  const profile = orgProfile && selected ? profileForRaise(orgProfile, selected) : orgProfile;
  const listHref = workspacePath(
    slug,
    selected
      ? `/fundraising/investoren?vorhaben=${encodeURIComponent(selected.id)}`
      : '/fundraising/investoren',
  );

  const today = new Date().toISOString().slice(0, 10);
  const memo = profile
    ? composeInvestorMemo(
        { name: tenant.name, website: tenant.website, location: tenant.location },
        profile,
        investor,
        today,
        selected ?? undefined,
      )
    : null;
  const missing = investor.notSourced;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-0">
      <div className="print:hidden">
        <Link href={listHref} className="text-sm text-text-muted underline">
          Alle Investoren
        </Link>
        {selected ? (
          <p className="mt-1 text-sm text-text-secondary">
            Passung für das Vorhaben «{selected.title}».
          </p>
        ) : null}
        <PageHeader
          title={investor.name}
          subtitle="Was das Register über diesen Investor weiss, und woher. Recherchiert, nicht vom Investor bestätigt."
        />

        <section aria-labelledby="fit" className="mb-10">
          <h2 id="fit" className="heading-subsection mb-3">
            Passung zu {tenant.name}
          </h2>
          {memo ? (
            <Card>
              <FitSummary fit={memo.fit} />
            </Card>
          ) : (
            <Callout color="warning">
              Für {tenant.name} ist nicht erfasst, was gesucht wird. Ohne diese Angaben gibt es
              keine Passung und kein Memo.
            </Callout>
          )}
        </section>

        <section aria-labelledby="facts" className="mb-10">
          <h2 id="facts" className="heading-subsection mb-3">
            Angaben mit Quelle
          </h2>
          <Card>
            <dl>
              <SourcedFact label="Website" fact={investor.website} today={today}>
                <a
                  href={investor.website.value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 break-all"
                >
                  {investor.website.value}
                </a>
              </SourcedFact>
              <SourcedFact label="Art" fact={investor.kind} today={today}>
                {KIND_LABELS[investor.kind.value]}
              </SourcedFact>
              <SourcedFact
                label="Phasen"
                fact={investor.stages}
                missing={missing.stages}
                today={today}
              >
                {investor.stages?.value.map((s) => STAGE_LABELS[s]).join(', ')}
              </SourcedFact>
              <SourcedFact
                label="Sektoren"
                fact={investor.sectors}
                missing={missing.sectors}
                today={today}
              >
                {investor.sectors?.value.stated}
              </SourcedFact>
              <SourcedFact
                label="Ticketgrösse"
                fact={investor.checkSize}
                missing={missing.checkSize}
                today={today}
              >
                {investor.checkSize && formatRange(investor.checkSize.value)}
              </SourcedFact>
              <SourcedFact
                label="Geografie"
                fact={investor.geography}
                missing={missing.geography}
                today={today}
              >
                {investor.geography &&
                  `${investor.geography.value.stated} (${investor.geography.value.regions
                    .map((r) => REGION_LABELS[r])
                    .join(', ')})`}
              </SourcedFact>
              <SourcedFact label="Sitz" fact={investor.hq} missing={missing.hq} today={today}>
                {investor.hq?.value}
              </SourcedFact>
              <SourcedFact
                label="Öffentlicher Weg zur Kontaktaufnahme"
                fact={investor.pitchUrl}
                missing={missing.pitchUrl}
                today={today}
              >
                {investor.pitchUrl && (
                  <a
                    href={investor.pitchUrl.value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 break-all"
                  >
                    {investor.pitchUrl.value}
                  </a>
                )}
              </SourcedFact>
            </dl>
          </Card>
        </section>

        <section aria-labelledby="deals" className="mb-10">
          <h2 id="deals" className="heading-subsection mb-3">
            Belegte Beteiligungen
          </h2>
          {investor.recentDeals.length === 0 ? (
            <p className="text-sm text-text-muted">Nicht belegt. {missing.recentDeals}</p>
          ) : (
            <Card>
              <ul className="divide-y divide-border-subtle">
                {investor.recentDeals.map((deal) => (
                  <li key={`${deal.company}-${deal.sourceUrl}`} className="py-3">
                    <p className="heading-detail">{deal.company}</p>
                    <p className="text-sm text-text-secondary">
                      {[deal.what, deal.round, deal.amount, deal.date].filter(Boolean).join(' · ')}
                    </p>
                    <SourceNote sourceUrl={deal.sourceUrl} readAt={deal.readAt} today={today} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      </div>

      {memo && (
        <section aria-labelledby="memo">
          <div className="mb-3 flex items-center justify-between gap-4 print:hidden">
            <h2 id="memo" className="heading-subsection">
              Kurzmemo
            </h2>
            <PrintButton label="Memo drucken" />
          </div>
          <p className="mb-4 text-sm text-text-muted print:hidden">
            Ein Entwurf für {tenant.name}, zum Lesen, Überarbeiten und persönlichen Versenden.
            Hirnli versendet nichts und veröffentlicht dieses Memo nicht.
          </p>
          <Card>
            <article>
              <h3 className="heading-card">{memo.title}</h3>
              <p className="text-xs text-text-muted">Stand {formatDateCH(memo.date)}</p>
              {memo.sections.map((section) => (
                <div key={section.heading} className="mt-5">
                  <h4 className="heading-detail">{section.heading}</h4>
                  <ul className="mt-1 space-y-1 text-sm text-text-primary">
                    {section.lines.map((line) => (
                      <li key={line.text}>
                        {line.text}
                        {line.url && (
                          <>
                            {' '}
                            <a
                              href={line.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-text-muted underline break-all"
                            >
                              {line.url}
                            </a>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </article>
          </Card>
          {memo.open.length > 0 && (
            <Callout color="warning" className="mt-4 print:hidden">
              <p className="heading-detail">Offen, bevor dieses Memo verschickt werden kann</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {memo.open.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Callout>
          )}
        </section>
      )}
    </div>
  );
}
