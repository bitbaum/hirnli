/**
 * Public programmes: money from a federal office, a canton or the EU.
 *
 * Every fact shows the sentence it rests on, the page and the day it was read.
 * What a page does not state says so. Hirnli applies to no programme.
 */

import { requireOrgPage } from '@/lib/auth/require';
import type { Metadata } from 'next';
import PageHeader from '@/components/layout/PageHeader';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { LegalStandingNotice } from '@/components/foundation/LegalStandingNotice';
import { getAllProgrammes } from '@/lib/db/programmes-repo';
import { getThemeVocabulary } from '@/lib/content/themes-source';
import { legalStanding } from '@/lib/domain/legal-standing';
import { compareProgrammes, programmeFit } from '@/lib/domain/programme-fit';
import { PROGRAMME_LEVEL_LABELS, type Programme } from '@/lib/schemas/programme';
import { getTenant } from '@/lib/tenant/resolve';
import { workspacePath } from '@/lib/tenant/workspace-path';
import { formatDateCH } from '@/lib/utils/format';

export const metadata: Metadata = {
  title: 'Öffentliche Programme',
  description: 'Förderprogramme von Bund, Kanton und EU, jede Angabe mit Quelle',
};
export const dynamic = 'force-dynamic';

const INSTRUMENT_LABELS: Record<Programme['instrument'], string> = {
  grant: 'Förderbeitrag',
  loan: 'Darlehen',
  voucher: 'Gutschein',
  other: 'Förderbeitrag und weitere Instrumente',
};

const FIELD_LABELS = {
  whoMayApply: 'Wer einreichen kann',
  amount: 'Betrag',
  ownContribution: 'Eigenanteil',
  deadlines: 'Fristen',
} as const;

type Fact = { value: string; sourceUrl: string; readAt: string; quote?: string };

function SourcedLine({ label, fact }: { label: string; fact: Fact }) {
  return (
    <div>
      <dt className="text-xs font-medium text-text-muted">{label}</dt>
      <dd className="text-sm text-text-primary">
        {fact.value}
        {fact.quote ? (
          <span className="mt-0.5 block text-xs text-text-secondary">
            «{fact.quote}»{' '}
            <a href={fact.sourceUrl} className="underline" rel="noreferrer">
              Quelle
            </a>
            , gelesen {formatDateCH(fact.readAt)}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

export default async function ProgrammePage({ params }: { params: Promise<{ slug: string }> }) {
  await requireOrgPage();
  const { slug } = await params;
  const [programmes, tenant, vocabulary] = await Promise.all([
    getAllProgrammes(),
    getTenant(),
    getThemeVocabulary(),
  ]);
  const standing = legalStanding(tenant);
  const rows = programmes
    .map((programme) => ({ programme, fit: programmeFit(programme, vocabulary, standing) }))
    .sort(compareProgrammes);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-0">
      <PageHeader
        title="Öffentliche Programme"
        subtitle="Förderprogramme von Bund, Kanton und EU, von Hand aus den Seiten der Programme gelesen. Jede Angabe trägt den Satz, auf dem sie beruht, die Seite und das Datum. Hirnli reicht nirgends etwas ein."
      />

      <LegalStandingNotice tenant={tenant} only="public-programmes" />

      {rows.length === 0 ? (
        <EmptyState
          title="Noch keine Programme im Register"
          description="Das Register wird aus einer geprüften Liste importiert."
          action={{
            label: 'Zu den Stiftungen',
            href: workspacePath(slug, '/fundraising/stiftungen'),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map(({ programme: p, fit }) => (
            <li
              key={p.id}
              className={`rounded-lg border border-border-default p-4 ${fit.closedWithoutEntity ? 'opacity-80' : ''}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-text-primary">
                  <a href={p.url} className="hover:underline" rel="noreferrer">
                    {p.name}
                  </a>
                </h2>
                <div className="flex flex-wrap gap-1">
                  <Badge color="gray">{PROGRAMME_LEVEL_LABELS[p.level]}</Badge>
                  <Badge color="gray">{INSTRUMENT_LABELS[p.instrument]}</Badge>
                  {fit.closedWithoutEntity ? (
                    <Badge color="orange">Erst mit Rechtsträger</Badge>
                  ) : null}
                </div>
              </div>
              <p className="text-sm text-text-secondary">
                {p.operator} · {p.area}
              </p>
              {fit.themes.length > 0 ? (
                <p className="mt-1 text-sm text-text-primary">
                  Berührt Ihre Themen: {fit.themes.map((t) => vocabulary.label(t)).join(', ')}
                </p>
              ) : null}

              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <SourcedLine label="Was gefördert wird" fact={p.funds} />
                {p.whoMayApply ? (
                  <SourcedLine
                    label={FIELD_LABELS.whoMayApply}
                    fact={{ ...p.whoMayApply, value: p.whoMayApply.value.stated }}
                  />
                ) : null}
                {p.amount ? <SourcedLine label={FIELD_LABELS.amount} fact={p.amount} /> : null}
                {p.ownContribution ? (
                  <SourcedLine label={FIELD_LABELS.ownContribution} fact={p.ownContribution} />
                ) : null}
                {p.deadlines ? (
                  <SourcedLine label={FIELD_LABELS.deadlines} fact={p.deadlines} />
                ) : null}
              </dl>

              {Object.keys(p.notSourced).length > 0 ? (
                <ul className="mt-3 text-xs text-text-muted">
                  {Object.entries(p.notSourced).map(([field, why]) => (
                    <li key={field}>
                      {FIELD_LABELS[field as keyof typeof FIELD_LABELS]}: {why}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
