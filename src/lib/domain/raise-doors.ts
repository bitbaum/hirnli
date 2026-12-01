/**
 * Where a raise can be taken: which kind of money leads to which funders, and
 * what the organisation's legal standing closes on the way.
 *
 * Pure. It reads the raise and the standing; it knows no funder.
 */

import type { Instrument, Raise } from '@/lib/schemas/raise';
import type { RaiseProfile } from '@/lib/schemas/investor';
import { slugify } from '@/lib/tenant/org-naming';
import type { LegalStanding } from './legal-standing';

export type Door = {
  instrument: Instrument;
  /** open: ask. limited: some are closed. closed: none can be asked. none-yet: Hirnli has no register for it. */
  state: 'open' | 'limited' | 'closed' | 'none-yet';
  /** Which list in the workspace holds these funders, as a path under the workspace. */
  listPath: string | null;
  /** A second list for the same kind of money, e.g. public programmes beside foundations. */
  alsoPath?: { label: string; path: string };
  note: string;
};

export function doorsFor(raise: Pick<Raise, 'instruments'>, standing: LegalStanding): Door[] {
  return raise.instruments.map((instrument): Door => {
    switch (instrument) {
      case 'grant':
        return standing.hasEntity
          ? {
              instrument,
              state: 'open',
              listPath: '/fundraising/stiftungen',
              alsoPath: { label: 'Öffentliche Programme', path: '/fundraising/programme' },
              note: 'Stiftungen und öffentliche Programme im Register.',
            }
          : {
              instrument,
              state: 'limited',
              listPath: '/fundraising/stiftungen',
              alsoPath: { label: 'Öffentliche Programme', path: '/fundraising/programme' },
              note: 'Ohne Rechtsträger bleiben Stiftungen verschlossen, die eine Steuerbefreiung verlangen, und Programme, die eine Organisation verlangen.',
            };
      case 'equity':
        return standing.hasEntity
          ? {
              instrument,
              state: 'open',
              listPath: '/fundraising/investoren',
              note: 'Investoren im Register.',
            }
          : {
              instrument,
              state: 'closed',
              listPath: '/fundraising/investoren',
              note: 'Eine Beteiligung braucht eine Gesellschaft. Bis dahin ist das Register eine Leseliste.',
            };
      case 'donation':
        return {
          instrument,
          state: 'none-yet',
          listPath: null,
          note: 'Hirnli führt noch kein Register für Spenderinnen und Spender.',
        };
      case 'loan':
        return {
          instrument,
          state: 'none-yet',
          listPath: null,
          note: 'Hirnli führt noch kein Register für Darlehensgeber.',
        };
    }
  });
}

/** `1200000` → `1’200’000`, the Swiss way, without a locale lookup. */
export function formatAmount(amount: NonNullable<Raise['amount']>): string {
  const grouped = String(amount.value).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
  return `${amount.currency} ${grouped}`;
}

/** A URL-safe id from a title, unique among the ids already taken. */
export function raiseIdFor(title: string, taken: readonly string[]): string {
  // The same rules that turn an organisation's name into its address.
  const base = slugify(title) || 'vorhaben';
  if (!taken.includes(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!taken.includes(candidate)) return candidate;
  }
}

/** One application as the Vorhaben page needs it. */
export type RaiseApplication = {
  status: string;
  active: boolean;
  requestedAmount: number | null;
  awardedAmount: number | null;
};

export type RaiseProgress = {
  applications: number;
  /** Still being pursued: not accepted, rejected or withdrawn. */
  active: number;
  /** Asked for in running and decided applications, CHF. Unknown amounts are counted apart. */
  requested: number;
  requestedUnknown: number;
  /** Granted, CHF: accepted applications with an awarded amount. */
  awarded: number;
  /** Share of the target granted, 0..1; null without a target in CHF. */
  covered: number | null;
};

/**
 * What has been asked for and granted against one Vorhaben. Withdrawn and
 * rejected applications count as applications but not as money asked for:
 * the sum is what is still, or was successfully, on the table.
 */
export function raiseProgress(
  raise: Pick<Raise, 'amount'>,
  apps: readonly RaiseApplication[],
): RaiseProgress {
  const onTable = apps.filter((a) => a.status !== 'rejected' && a.status !== 'withdrawn');
  const requested = onTable.reduce((sum, a) => sum + (a.requestedAmount ?? 0), 0);
  const awarded = apps
    .filter((a) => a.status === 'accepted')
    .reduce((sum, a) => sum + (a.awardedAmount ?? 0), 0);
  const target = raise.amount?.currency === 'CHF' ? raise.amount.value : null;
  return {
    applications: apps.length,
    active: apps.filter((a) => a.active).length,
    requested,
    requestedUnknown: onTable.filter((a) => a.requestedAmount === null).length,
    awarded,
    covered: target ? Math.min(1, awarded / target) : null,
  };
}

/**
 * The organisation's investor profile, narrowed to one Vorhaben: the amount
 * sought is that Vorhaben's, or, when it has none, its reason for none.
 * Everything else (stage, sectors, region) is the organisation's.
 */
export function profileForRaise(
  profile: RaiseProfile,
  raise: Pick<Raise, 'amount' | 'amountOpenBecause'>,
): RaiseProfile {
  if (raise.amount) {
    const { currency, value } = raise.amount;
    const notStated = { ...profile.notStated };
    delete notStated.amount;
    return { ...profile, amount: { currency, min: value, max: value }, notStated };
  }
  const rest = { ...profile };
  delete rest.amount;
  return {
    ...rest,
    notStated: { ...profile.notStated, amount: raise.amountOpenBecause ?? 'Betrag offen' },
  };
}
