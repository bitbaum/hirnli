/**
 * What an organisation's legal standing opens and closes.
 *
 * "No legal entity yet" is a real answer, and for a seeker it is the first
 * thing that matters: it decides which kinds of funder can be asked at all.
 * BiasLens and Heidi both stand there. Before this, the form demanded a legal
 * form and nothing downstream read it.
 *
 * What is said here is either a rule of law with its source, or plain logic.
 * What a particular funder requires is a fact about that funder and belongs
 * in the register, never here.
 */

import type { Tenant } from '@/lib/tenant/profile';

/** Federal Act on Direct Federal Tax, Art. 56 lit. g: who can be tax-exempt. */
export const TAX_EXEMPTION_SOURCE = {
  label: 'Art. 56 Bst. g DBG',
  url: 'https://www.fedlex.admin.ch/eli/cc/1991/1184_1184_1184/de#art_56',
  readAt: '2026-12-01',
} as const;

/** What is stored for an organisation that has no legal entity. */
export const NO_LEGAL_ENTITY_FORM = 'Kein Rechtsträger';

export type FunderDoor =
  'tax-exempt-grants' | 'public-programmes' | 'equity' | 'grants' | 'donations';

export type LegalStanding = {
  hasEntity: boolean;
  /** States a tax exemption of its own. */
  taxExempt: boolean;
  /** Kinds of funding that cannot be asked for as things stand, each with why. */
  closed: { door: FunderDoor; label: string; why: string }[];
  /** What a legal entity would make possible. Empty when there is one. */
  unlocks: string[];
};

type StandingInput = Pick<Tenant, 'hasLegalEntity' | 'taxExemption'>;

export function hasLegalEntity(tenant: Pick<Tenant, 'hasLegalEntity'>): boolean {
  // Absent means yes: every organisation entered before this field stated a
  // legal form of its own. Only an explicit `false` says there is none.
  return tenant.hasLegalEntity !== false;
}

export function legalStanding(tenant: StandingInput): LegalStanding {
  const entity = hasLegalEntity(tenant);
  const taxExempt = entity && Boolean(tenant.taxExemption);
  if (entity) {
    return { hasEntity: true, taxExempt, closed: [], unlocks: [] };
  }
  return {
    hasEntity: false,
    taxExempt: false,
    closed: [
      {
        door: 'tax-exempt-grants',
        label: 'Stiftungen, die eine Steuerbefreiung verlangen',
        why: 'Von der Steuer befreit werden können nur juristische Personen. Ohne Rechtsträger gibt es keine Steuerbefreiung, die sich vorweisen liesse.',
      },
      {
        door: 'public-programmes',
        label: 'Öffentliche Programme, die eine Organisation verlangen',
        why: 'So steht es auf der Seite des jeweiligen Programms. In der Liste der Programme sind sie markiert.',
      },
      {
        door: 'equity',
        label: 'Beteiligungen von Investoren',
        why: 'Eine Beteiligung braucht eine Gesellschaft, an der man sich beteiligen kann.',
      },
    ],
    unlocks: [
      'Eine Steuerbefreiung beantragen, wenn der Zweck gemeinnützig ist',
      'Gesuche im eigenen Namen einreichen und Beiträge auf ein eigenes Konto erhalten',
      'Als Gesellschaft: Anteile ausgeben',
    ],
  };
}

/**
 * The legal form as it reads after «Als …» in a letter. An organisation
 * without an entity is a project, and must not be written up as anything more.
 */
export function legalFormInSentence(tenant: Pick<Tenant, 'legalForm' | 'hasLegalEntity'>): string {
  if (!hasLegalEntity(tenant)) return 'Projekt ohne eigenen Rechtsträger';
  return tenant.legalForm.charAt(0).toLowerCase() + tenant.legalForm.slice(1);
}
