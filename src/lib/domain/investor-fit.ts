/**
 * Does this investor suit what this seeker is raising?
 *
 * Four questions, each answered from sourced register facts and the seeker's
 * own raise profile. Each has three answers, not two: when either side has no
 * value the answer is `unknown`, and unknown is never counted as a match. A
 * fit score that quietly treats "we could not find their check size" as "the
 * check size suits us" is the investor-side version of a guessed website.
 *
 * Pure: no I/O, no clock.
 */

import {
  InvestorStage,
  type Investor,
  type InvestorRegion,
  type MoneyRange,
  type RaiseProfile,
} from '@/lib/schemas/investor';

export type FitAnswer = 'match' | 'mismatch' | 'unknown';
export type FitDimensionId = 'stage' | 'sector' | 'geography' | 'checkSize';

export interface FitDimension {
  id: FitDimensionId;
  answer: FitAnswer;
  /** German, shown beside the answer. Says which side lacks a value. */
  reason: string;
}

export interface InvestorFit {
  dimensions: FitDimension[];
  matches: number;
  mismatches: number;
  unknowns: number;
}

export const FIT_DIMENSION_LABELS: Record<FitDimensionId, string> = {
  stage: 'Phase',
  sector: 'Sektor',
  geography: 'Geografie',
  checkSize: 'Ticketgrösse',
};

export const STAGE_LABELS: Record<InvestorStage, string> = {
  'pre-seed': 'Pre-Seed',
  seed: 'Seed',
  'series-a': 'Series A',
  'series-b': 'Series B',
  growth: 'Growth',
};

export const REGION_LABELS: Record<InvestorRegion, string> = {
  switzerland: 'Schweiz',
  europe: 'Europa',
  'united-kingdom': 'Vereinigtes Königreich',
  'north-america': 'Nordamerika',
  global: 'weltweit',
};

/** Which investor regions cover a seeker based in a given region. */
const COVERED_BY: Record<Exclude<InvestorRegion, 'global'>, InvestorRegion[]> = {
  switzerland: ['switzerland', 'europe', 'global'],
  europe: ['europe', 'global'],
  'united-kingdom': ['united-kingdom', 'europe', 'global'],
  'north-america': ['north-america', 'global'],
};

function stageFit(investor: Investor, profile: RaiseProfile): FitDimension {
  if (!profile.stage) {
    return {
      id: 'stage',
      answer: 'unknown',
      reason: `Eigene Phase nicht angegeben${reasonSuffix(profile.notStated.stage)}`,
    };
  }
  if (!investor.stages) {
    return { id: 'stage', answer: 'unknown', reason: 'Phasen des Investors nicht belegt' };
  }
  const stated = investor.stages.value.map((s) => STAGE_LABELS[s]).join(', ');
  return investor.stages.value.includes(profile.stage)
    ? { id: 'stage', answer: 'match', reason: `Investiert in ${stated}` }
    : {
        id: 'stage',
        answer: 'mismatch',
        reason: `Investiert in ${stated}, nicht in ${STAGE_LABELS[profile.stage]}`,
      };
}

function sectorFit(investor: Investor, profile: RaiseProfile): FitDimension {
  if (!investor.sectors) {
    return { id: 'sector', answer: 'unknown', reason: 'Sektoren des Investors nicht belegt' };
  }
  const tags = investor.sectors.value.tags;
  if (tags.includes('agnostic')) {
    return { id: 'sector', answer: 'match', reason: 'Investor nennt sich sektoroffen' };
  }
  const shared = profile.sectors.filter((s) => tags.includes(s));
  return shared.length > 0
    ? { id: 'sector', answer: 'match', reason: `Gemeinsam: ${shared.join(', ')}` }
    : { id: 'sector', answer: 'mismatch', reason: `Nennt: ${investor.sectors.value.stated}` };
}

function geographyFit(investor: Investor, profile: RaiseProfile): FitDimension {
  if (!profile.region) {
    return {
      id: 'geography',
      answer: 'unknown',
      reason: `Eigener Sitz nicht angegeben${reasonSuffix(profile.notStated.region)}`,
    };
  }
  if (!investor.geography) {
    return { id: 'geography', answer: 'unknown', reason: 'Geografie des Investors nicht belegt' };
  }
  const covers = COVERED_BY[profile.region];
  const stated = investor.geography.value.stated;
  return investor.geography.value.regions.some((r) => covers.includes(r))
    ? { id: 'geography', answer: 'match', reason: stated }
    : { id: 'geography', answer: 'mismatch', reason: stated };
}

/**
 * Ranges in different currencies are not compared. Converting needs a rate,
 * and a rate is a number nobody sourced.
 */
function checkSizeFit(investor: Investor, profile: RaiseProfile): FitDimension {
  if (!profile.amount) {
    return {
      id: 'checkSize',
      answer: 'unknown',
      reason: `Gesuchter Betrag nicht angegeben${reasonSuffix(profile.notStated.amount)}`,
    };
  }
  if (!investor.checkSize) {
    return { id: 'checkSize', answer: 'unknown', reason: 'Ticketgrösse nicht belegt' };
  }
  const theirs = investor.checkSize.value;
  const ours = profile.amount;
  if (theirs.currency !== ours.currency) {
    return {
      id: 'checkSize',
      answer: 'unknown',
      reason: `${formatRange(theirs)} gegenüber ${formatRange(ours)}: verschiedene Währungen, nicht verglichen`,
    };
  }
  const overlaps =
    (theirs.max === undefined || ours.min === undefined || ours.min <= theirs.max) &&
    (theirs.min === undefined || ours.max === undefined || ours.max >= theirs.min);
  return {
    id: 'checkSize',
    answer: overlaps ? 'match' : 'mismatch',
    reason: `Ticket ${formatRange(theirs)}, gesucht ${formatRange(ours)}`,
  };
}

function reasonSuffix(reason: string | undefined): string {
  return reason ? ` (${reason})` : '';
}

function formatAmount(n: number): string {
  if (n >= 1_000_000) return `${n / 1_000_000} Mio.`;
  if (n >= 1_000) return `${n / 1_000} Tsd.`;
  return String(n);
}

export function formatRange(r: MoneyRange): string {
  if (r.min !== undefined && r.max !== undefined) {
    return `${r.currency} ${formatAmount(r.min)} bis ${formatAmount(r.max)}`;
  }
  if (r.max !== undefined) return `bis ${r.currency} ${formatAmount(r.max)}`;
  return `ab ${r.currency} ${formatAmount(r.min!)}`;
}

export function computeInvestorFit(investor: Investor, profile: RaiseProfile): InvestorFit {
  const dimensions = [
    stageFit(investor, profile),
    sectorFit(investor, profile),
    geographyFit(investor, profile),
    checkSizeFit(investor, profile),
  ];
  const count = (a: FitAnswer) => dimensions.filter((d) => d.answer === a).length;
  return {
    dimensions,
    matches: count('match'),
    mismatches: count('mismatch'),
    unknowns: count('unknown'),
  };
}

/**
 * Order for the list: fewest contradictions first, then most confirmed
 * matches. An investor with one known mismatch ranks below one about whom
 * nothing is known, because a mismatch is information and an unknown is not.
 */
export function compareFit(a: InvestorFit, b: InvestorFit): number {
  return a.mismatches - b.mismatches || b.matches - a.matches;
}

/** How many days old a read date is. `today` is passed in; this file has no clock. */
export function daysSince(readAt: string, today: string): number {
  return Math.round((Date.parse(today) - Date.parse(readAt)) / 86_400_000);
}

/** Fleet rule: a changeable fact older than this is a lead, not a fact. */
export const STALE_AFTER_DAYS = 14;
