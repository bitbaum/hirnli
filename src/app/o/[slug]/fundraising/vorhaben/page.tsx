/**
 * Vorhaben: what this organisation wants money for.
 *
 * One entry per thing to be funded, with its amount (or why there is none
 * yet), the kinds of money the organisation can take for it, and where each
 * kind leads in Hirnli given the organisation's legal standing.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import Badge from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getRaises } from '@/lib/content/raises-source';
import { legalStanding } from '@/lib/domain/legal-standing';
import { doorsFor, formatAmount, type Door } from '@/lib/domain/raise-doors';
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
  const { slug } = await params;
  const [raises, tenant] = await Promise.all([getRaises(), getTenant()]);
  const standing = legalStanding(tenant);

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
