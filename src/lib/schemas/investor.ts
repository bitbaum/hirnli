/**
 * Investors — the second register, beside foundations.
 *
 * There is no official register of investors, so every row is typed by a
 * person who opened a page and read it. The shape below makes that the only
 * way a fact can get in: a fact is a value TOGETHER WITH the URL it was read
 * from and the date it was read (`sourced()`), and the schema has no slot for
 * a bare value. A field nobody could source is absent, and `notSourced` says
 * why, so a page can say "not sourced" instead of leaving a silent gap.
 *
 * Deliberately absent: people. No names, emails or phone numbers of partners
 * or staff. `pitchUrl` is the one contact-shaped field and holds only a page
 * the investor itself publishes for being approached.
 *
 * See docs/FUNDERS.md.
 */

import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'expected an https:// URL');

/** A value, where it was read, and when. There is no unsourced variant. */
export function sourced<T extends z.ZodType>(value: T) {
  return z
    .object({
      value,
      /** The page that was opened. The fund's own site or a named news report. */
      sourceUrl: httpsUrl,
      readAt: isoDate,
      /** The sentence on that page the value rests on, verbatim. */
      quote: z.string().min(1).optional(),
    })
    .strict();
}

export const InvestorKind = z.enum([
  'venture-capital',
  'angel-network',
  'private-equity',
  'corporate-venture',
  'family-office',
  'accelerator',
]);
export type InvestorKind = z.infer<typeof InvestorKind>;

/** Ordered: fit compares positions, so the order is load-bearing. */
export const InvestorStage = z.enum(['pre-seed', 'seed', 'series-a', 'series-b', 'growth']);
export type InvestorStage = z.infer<typeof InvestorStage>;

/**
 * The curator's reading of what a fund says it invests in, as a small shared
 * vocabulary — the fund's own words are kept beside it (`stated`), because the
 * tag is an interpretation and the words are the fact.
 */
export const SectorTag = z.enum([
  'agnostic',
  'ai',
  'software',
  'media',
  'education',
  'deep-tech',
  'fintech',
  'health',
  'climate-energy',
  'security',
  'consumer',
]);
export type SectorTag = z.infer<typeof SectorTag>;

export const InvestorRegion = z.enum([
  'switzerland',
  'europe',
  'united-kingdom',
  'north-america',
  'global',
]);
export type InvestorRegion = z.infer<typeof InvestorRegion>;

const moneyRangeSchema = z
  .object({
    currency: z.enum(['CHF', 'EUR', 'USD', 'GBP']),
    min: z.number().positive().optional(),
    max: z.number().positive().optional(),
  })
  .strict()
  .refine((r) => r.min !== undefined || r.max !== undefined, 'a range needs a min or a max')
  .refine((r) => r.min === undefined || r.max === undefined || r.min <= r.max, 'min above max');
export type MoneyRange = z.infer<typeof moneyRangeSchema>;

const dealSchema = z
  .object({
    company: z.string().min(1),
    /** In the source's words: "pre-seed", "Series A", "Inception round". */
    round: z.string().min(1).optional(),
    /** In the source's words, with currency: "$16M", "£1 million". */
    amount: z.string().min(1).optional(),
    /** Full date, or a month (YYYY-MM) where the source prints no day. */
    date: z
      .string()
      .regex(/^\d{4}-\d{2}(-\d{2})?$/)
      .optional(),
    role: z.enum(['led', 'co-led', 'participated']).optional(),
    /** What the company does, in one phrase from the source. */
    what: z.string().min(1).optional(),
    sourceUrl: httpsUrl,
    readAt: isoDate,
  })
  .strict();
export type InvestorDeal = z.infer<typeof dealSchema>;

/** Field names that may be explained in `notSourced`. */
const SOURCEABLE = [
  'stages',
  'sectors',
  'checkSize',
  'geography',
  'hq',
  'pitchUrl',
  'recentDeals',
] as const;

export const investorSchema = z
  .object({
    /** kebab-case slug; the primary key. */
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    /** As the investor writes its own name. */
    name: z.string().min(1),
    /** The investor's own site, confirmed to be theirs by the page named. */
    website: sourced(httpsUrl),
    kind: sourced(InvestorKind),

    stages: sourced(z.array(InvestorStage).min(1)).optional(),
    sectors: sourced(
      z
        .object({
          /** The fund's own words. */
          stated: z.string().min(1),
          tags: z.array(SectorTag).min(1),
        })
        .strict(),
    ).optional(),
    /** First-investment size, as published. */
    checkSize: sourced(moneyRangeSchema).optional(),
    geography: sourced(
      z
        .object({
          stated: z.string().min(1),
          regions: z.array(InvestorRegion).min(1),
        })
        .strict(),
    ).optional(),
    hq: sourced(z.string().min(1)).optional(),
    /** A page the investor publishes for being approached. Never a person. */
    pitchUrl: sourced(httpsUrl).optional(),
    recentDeals: z.array(dealSchema).default([]),

    /** Field → why it has no value. Shown on the page in place of the value. */
    notSourced: z.partialRecord(z.enum(SOURCEABLE), z.string().min(1)).default({}),
  })
  .strict()
  .superRefine((inv, ctx) => {
    // A field is either sourced or explained, never both and never neither:
    // a silent gap reads as "we did not look", which is a different fact.
    for (const field of SOURCEABLE) {
      const present =
        field === 'recentDeals' ? inv.recentDeals.length > 0 : inv[field] !== undefined;
      const explained = inv.notSourced[field] !== undefined;
      if (present && explained) {
        ctx.addIssue({
          code: 'custom',
          path: ['notSourced', field],
          message: `${field} has a value and a reason for having none`,
        });
      }
      if (!present && !explained) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: `${field} is missing: give a sourced value or a notSourced reason`,
        });
      }
    }
  });

export type Investor = z.infer<typeof investorSchema>;

/** The file a person curates and `scripts/investor-import.ts` reads. */
export const investorSeedFileSchema = z
  .object({
    /** Who read the pages, and how, so a reader can judge the rows. */
    curation: z.string().min(1),
    investors: z.array(investorSchema).min(1),
    /** Leads that were looked at and did not become a row, with the reason. */
    dropped: z.array(z.object({ name: z.string(), reason: z.string() }).strict()).default([]),
  })
  .strict();

/**
 * What a seeker is raising — `org_content['raise-profile']`.
 *
 * The seeker's own statement, so nothing here is sourced to a third party; but
 * what it claims to have BUILT carries a link, because a memo repeats it to a
 * reader who will check.
 */
export const raiseProfileSchema = z
  .object({
    /** One or two sentences: what the organisation is, for an investor. */
    summary: z.string().min(1),
    stage: InvestorStage.optional(),
    sectors: z.array(SectorTag).min(1),
    /** Where the seeker is based, as a register region. */
    region: InvestorRegion.exclude(['global']).optional(),
    amount: moneyRangeSchema.optional(),
    /** Whether there is a company that could issue shares, and what it is. */
    legalEntity: z.string().min(1).optional(),
    built: z
      .array(z.object({ text: z.string().min(1), url: httpsUrl.optional() }).strict())
      .default([]),
    /** What is explicitly not built or not claimed. Printed on the memo. */
    notYet: z.array(z.string().min(1)).default([]),
    /** Field → why the seeker has not stated it. */
    notStated: z
      .partialRecord(z.enum(['stage', 'region', 'amount', 'legalEntity']), z.string().min(1))
      .default({}),
  })
  .strict();

export type RaiseProfile = z.infer<typeof raiseProfileSchema>;
