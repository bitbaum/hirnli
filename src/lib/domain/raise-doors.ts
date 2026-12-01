/**
 * Where a raise can be taken: which kind of money leads to which funders, and
 * what the organisation's legal standing closes on the way.
 *
 * Pure. It reads the raise and the standing; it knows no funder.
 */

import type { Instrument, Raise } from '@/lib/schemas/raise';
import { slugify } from '@/lib/tenant/org-naming';
import type { LegalStanding } from './legal-standing';

export type Door = {
  instrument: Instrument;
  /** open: ask. limited: some are closed. closed: none can be asked. none-yet: Hirnli has no register for it. */
  state: 'open' | 'limited' | 'closed' | 'none-yet';
  /** Which list in the workspace holds these funders, as a path under the workspace. */
  listPath: string | null;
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
              note: 'Stiftungen im Register.',
            }
          : {
              instrument,
              state: 'limited',
              listPath: '/fundraising/stiftungen',
              note: 'Ohne Rechtsträger bleiben Stiftungen verschlossen, die eine Steuerbefreiung verlangen.',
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
