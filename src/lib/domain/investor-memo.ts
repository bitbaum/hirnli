/**
 * The one-page memo for one investor — the investor-side Gesuch.
 *
 * Composed, like a Gesuch, from two things only: what the seeker has recorded
 * about itself (profile and raise profile) and what the register holds about
 * the investor with a source. It adds no sentence of its own about either. In
 * particular it never states that the investor is interested, open or raising,
 * and it prints the seeker's own "not yet" list, because a memo that leaves it
 * out is the memo the seeker later has to walk back.
 *
 * The memo is for the seeker to read, rework and send personally. Nothing here
 * sends it, and there is no public link to it. See docs/FUNDERS.md.
 */

import type { Investor, InvestorDeal, RaiseProfile } from '@/lib/schemas/investor';
import {
  computeInvestorFit,
  FIT_DIMENSION_LABELS,
  formatRange,
  STAGE_LABELS,
  type InvestorFit,
} from './investor-fit';

export interface MemoSeeker {
  name: string;
  website?: string;
  location?: string;
}

export interface MemoLine {
  text: string;
  /** Where a reader can check the line. */
  url?: string;
}

export interface MemoSection {
  heading: string;
  lines: MemoLine[];
}

export interface InvestorMemo {
  title: string;
  date: string;
  sections: MemoSection[];
  /** What is missing before this memo can be sent. Empty means nothing known. */
  open: string[];
  fit: InvestorFit;
}

function dealLine(deal: InvestorDeal): MemoLine {
  const parts = [deal.company];
  if (deal.what) parts.push(`(${deal.what})`);
  const round = [deal.round, deal.amount].filter(Boolean).join(', ');
  if (round) parts.push(`– ${round}`);
  if (deal.role) {
    parts.push(
      deal.role === 'led'
        ? '– angeführt'
        : deal.role === 'co-led'
          ? '– mit angeführt'
          : '– beteiligt',
    );
  }
  if (deal.date) parts.push(`– ${deal.date}`);
  return { text: parts.join(' '), url: deal.sourceUrl };
}

export function composeInvestorMemo(
  seeker: MemoSeeker,
  profile: RaiseProfile,
  investor: Investor,
  today: string,
  /** The Vorhaben the memo is about, when one is chosen: it says what the money is for. */
  raise?: { title: string; purpose: string },
): InvestorMemo {
  const fit = computeInvestorFit(investor, profile);
  const sections: MemoSection[] = [];

  sections.push({
    heading: `Was ${seeker.name} ist`,
    lines: [{ text: profile.summary, url: seeker.website }],
  });

  if (profile.built.length > 0) {
    sections.push({
      heading: 'Was gebaut ist',
      lines: profile.built.map((b) => ({ text: b.text, url: b.url })),
    });
  }

  if (profile.notYet.length > 0) {
    sections.push({
      heading: 'Was noch nicht gebaut ist',
      lines: profile.notYet.map((text) => ({ text })),
    });
  }

  // Why this reader: only dimensions the register confirms. An unknown is not
  // an argument, and a mismatch belongs under "open", not in the pitch.
  const why: MemoLine[] = fit.dimensions
    .filter((d) => d.answer === 'match')
    .map((d) => ({
      text: `${FIT_DIMENSION_LABELS[d.id]}: ${d.reason}`,
      url:
        d.id === 'stage'
          ? investor.stages?.sourceUrl
          : d.id === 'sector'
            ? investor.sectors?.sourceUrl
            : d.id === 'geography'
              ? investor.geography?.sourceUrl
              : investor.checkSize?.sourceUrl,
    }));
  if (why.length > 0) {
    sections.push({ heading: `Warum ${investor.name}`, lines: why });
  }

  if (investor.recentDeals.length > 0) {
    sections.push({
      heading: `Belegte Beteiligungen von ${investor.name}`,
      lines: investor.recentDeals.map(dealLine),
    });
  }

  const ask: MemoLine[] = [];
  if (raise) ask.push({ text: `Wofür: ${raise.title}. ${raise.purpose}` });
  if (profile.stage) ask.push({ text: `Phase: ${STAGE_LABELS[profile.stage]}` });
  if (profile.amount) ask.push({ text: `Gesuchter Betrag: ${formatRange(profile.amount)}` });
  if (profile.legalEntity) ask.push({ text: `Rechtsträger: ${profile.legalEntity}` });
  if (ask.length > 0) sections.push({ heading: 'Was gesucht wird', lines: ask });

  const open: string[] = [];
  for (const [field, reason] of Object.entries(profile.notStated)) {
    const label =
      field === 'amount'
        ? 'Gesuchter Betrag'
        : field === 'stage'
          ? 'Phase'
          : field === 'region'
            ? 'Sitz'
            : 'Rechtsträger';
    open.push(`${label} nicht angegeben: ${reason}`);
  }
  for (const d of fit.dimensions) {
    if (d.answer === 'mismatch')
      open.push(`${FIT_DIMENSION_LABELS[d.id]} passt nicht: ${d.reason}`);
  }
  if (!investor.pitchUrl) {
    open.push(
      `Kein öffentlicher Weg zur Kontaktaufnahme belegt${
        investor.notSourced.pitchUrl ? `: ${investor.notSourced.pitchUrl}` : ''
      }`,
    );
  }

  return {
    title: `${seeker.name} – Kurzmemo für ${investor.name}`,
    date: today,
    sections,
    open,
    fit,
  };
}
