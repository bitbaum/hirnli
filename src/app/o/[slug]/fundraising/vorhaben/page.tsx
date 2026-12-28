/**
 * Vorhaben: what this organisation wants money for.
 *
 * One entry per thing to be funded, with its amount (or why there is none
 * yet), the kinds of money the organisation can take for it, and where each
 * kind leads in Hirnli given the organisation's legal standing.
 */

import { requireOrgPage } from '@/lib/auth/require';
import type { Metadata } from 'next';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import Badge from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getRaises } from '@/lib/content/raises-source';
import { legalStanding } from '@/lib/domain/legal-standing';
import {
  doorsFor,
  formatAmount,
  raiseProgress,
  type Door,
  type RaiseApplication,
} from '@/lib/domain/raise-doors';
import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { applications, foundations } from '@/lib/db/schema';
import { getStatusConfig, isActiveApplication } from '@/lib/config/application-statuses';
import { INSTRUMENT_LABELS, RAISE_STATUS_LABELS, type RaiseStatus } from '@/lib/schemas/raise';
import { getTenant } from '@/lib/tenant/resolve';
import { workspacePath } from '@/lib/tenant/workspace-path';
import { NewRaiseForm } from './NewRaiseForm';
import { setRaiseStatus } from './actions';

export const metadata: Metadata = { title: 'Vorhaben', robots: { index: false } };
export const dynamic = 'force-dynamic';

const DOOR_LABEL: Record<Door['state'], string> = {
  open: 'offen',
  limited: 'teilweise offen',
  closed: 'verschlossen',
  'none-yet': 'noch kein Register',
};

const NEXT_STATUS: Record<RaiseStatus, { to: RaiseStatus; label: string }[]> = {
  draft: [{ to: 'open', label: 'Als offen führen' }],
  open: [
    { to: 'closed', label: 'Abschliessen' },
    { to: 'draft', label: 'Zurück zum Entwurf' },
  ],
  closed: [{ to: 'open', label: 'Wieder öffnen' }],
};

export default async function VorhabenPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireOrgPage();
  const { slug } = await params;
  const [raises, tenant] = await Promise.all([getRaises(), getTenant()]);
  const standing = legalStanding(tenant);

  // Applications that name a Vorhaben, this organisation's only.
  const linked = await db
    .select({
      id: applications.id,
      raiseId: applications.raiseId,
      status: applications.status,
      requestedAmount: applications.requestedAmount,
      awardedAmount: applications.awardedAmount,
      foundationName: foundations.name,
    })
    .from(applications)
    .leftJoin(foundations, eq(applications.foundationId, foundations.id))
    .where(and(eq(applications.orgId, tenant.orgId), isNotNull(applications.raiseId)));
  const byRaise = new Map<string, typeof linked>();
  for (const row of linked) {
    const list = byRaise.get(row.raiseId!) ?? [];
    list.push(row);
    byRaise.set(row.raiseId!, list);
  }
  const asProgressInput = (rows: typeof linked): RaiseApplication[] =>
    rows.map((r) => ({
      status: r.status,
      active: isActiveApplication(r.status) && r.status !== 'accepted',
      requestedAmount: r.requestedAmount,
      awardedAmount: r.awardedAmount,
    }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-0">
      <PageHeader
        title="Vorhaben"
        subtitle="Wofür Sie Geld suchen. Ein Eintrag pro Vorhaben: was damit getan wird, wie viel es braucht und welche Art von Geld Sie dafür annehmen können."
      />

      {raises.length === 0 ? (
        <p className="mb-8 text-text-secondary">
          Noch kein Vorhaben festgehalten. Geldgeber finanzieren etwas Bestimmtes; halten Sie unten
          das erste fest.
        </p>
      ) : (
        <ul className="mb-10 flex flex-col gap-4">
          {raises.map((raise) => (
            <li key={raise.id} className="rounded-lg border border-border-default p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-text-primary">{raise.title}</h2>
                <Badge color={raise.status === 'open' ? 'green' : 'gray'}>
                  {RAISE_STATUS_LABELS[raise.status]}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-text-secondary">{raise.purpose}</p>
              <p className="mt-2 text-sm text-text-primary">
                {raise.amount ? (
                  <strong>{formatAmount(raise.amount)}</strong>
                ) : (
                  <>Betrag offen: {raise.amountOpenBecause}</>
                )}
              </p>

              <RaiseApplications
                slug={slug}
                raise={raise}
                rows={byRaise.get(raise.id) ?? []}
                progress={raiseProgress(raise, asProgressInput(byRaise.get(raise.id) ?? []))}
              />

              <ul className="mt-3 flex flex-col gap-1 text-sm">
                {doorsFor(raise, standing).map((door) => (
                  <li key={door.instrument} className="text-text-secondary">
                    <strong className="text-text-primary">
                      {INSTRUMENT_LABELS[door.instrument]}
                    </strong>{' '}
                    ({DOOR_LABEL[door.state]}): {door.note}{' '}
                    {door.listPath && door.state !== 'none-yet' ? (
                      <Link href={workspacePath(slug, door.listPath)} className="underline">
                        Zur Liste
                      </Link>
                    ) : null}
                    {door.alsoPath && door.state !== 'none-yet' ? (
                      <>
                        {' · '}
                        <Link href={workspacePath(slug, door.alsoPath.path)} className="underline">
                          {door.alsoPath.label}
                        </Link>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex flex-wrap gap-2">
                {NEXT_STATUS[raise.status].map((next) => (
                  <form key={next.to} action={setRaiseStatus}>
                    <input type="hidden" name="orgSlug" value={slug} />
                    <input type="hidden" name="id" value={raise.id} />
                    <input type="hidden" name="status" value={next.to} />
                    <Button type="submit" variant="secondary">
                      {next.label}
                    </Button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-lg border border-border-default p-4">
        <h2 className="mb-3 text-lg font-semibold text-text-primary">Neues Vorhaben</h2>
        <NewRaiseForm orgSlug={slug} />
      </section>
    </div>
  );
}

function chf(value: number): string {
  return formatAmount({ currency: 'CHF', value });
}

/** The applications that ask money for one Vorhaben, and what they add up to. */
function RaiseApplications({
  slug,
  raise,
  rows,
  progress,
}: {
  slug: string;
  raise: { amount?: { currency: string; value: number } };
  rows: {
    id: string;
    status: Parameters<typeof getStatusConfig>[0];
    requestedAmount: number | null;
    awardedAmount: number | null;
    foundationName: string | null;
  }[];
  progress: ReturnType<typeof raiseProgress>;
}) {
  if (rows.length === 0) {
    return (
      <p className="mt-3 text-sm text-text-secondary">
        Noch kein Gesuch diesem Vorhaben zugeordnet. Im Gesuch lässt sich das Vorhaben wählen.
      </p>
    );
  }
  return (
    <div className="mt-3 rounded-lg bg-surface-raised p-3 text-sm">
      <p className="text-text-primary">
        {progress.applications} {progress.applications === 1 ? 'Gesuch' : 'Gesuche'},{' '}
        {progress.active} laufend. Beantragt {chf(progress.requested)}
        {progress.requestedUnknown > 0 ? ` (bei ${progress.requestedUnknown} ohne Betrag)` : ''},
        zugesagt {chf(progress.awarded)}
        {progress.covered !== null && raise.amount
          ? ` von ${formatAmount(raise.amount as { currency: 'CHF'; value: number })} (${Math.round(progress.covered * 100)} %)`
          : ''}
        .
      </p>
      <ul className="mt-2 flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.id}>
            <Link
              href={workspacePath(slug, `/fundraising/applications/${r.id}`)}
              className="underline"
            >
              {r.foundationName ?? 'Unbekannte Stiftung'}
            </Link>{' '}
            <span className="text-text-secondary">
              · {getStatusConfig(r.status)?.label ?? r.status}
              {r.requestedAmount ? ` · beantragt ${chf(r.requestedAmount)}` : ''}
              {r.awardedAmount ? ` · zugesagt ${chf(r.awardedAmount)}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
