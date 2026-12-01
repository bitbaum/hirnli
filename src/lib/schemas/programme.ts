/**
 * A public funding programme: money from a federal office, a canton, a city or
 * the EU, for projects that fit its purpose.
 *
 * There is no register of programmes to import, so each row is curated by hand
 * from the operator's own pages. Every fact carries the page it was read on,
 * the day, and the sentence it rests on, verbatim (`sourced`, shared with the
 * investor register). What a page does not state is left out and named in
 * `notSourced` with the reason; it is never filled in.
 *
 * See docs/FUNDERS.md, "Public programmes".
 */

import { z } from 'zod';
import { sourced } from './investor';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'expected an https:// URL');

export const ProgrammeLevel = z.enum(['federal', 'cantonal', 'municipal', 'european']);
export type ProgrammeLevel = z.infer<typeof ProgrammeLevel>;

export const PROGRAMME_LEVEL_LABELS: Record<ProgrammeLevel, string> = {
  federal: 'Bund',
  cantonal: 'Kanton',
  municipal: 'Gemeinde',
  european: 'EU',
};

/** Whether the programme's own page asks for a legal person as applicant. */
export const LegalEntityRule = z.enum(['required', 'not-required']);
export type LegalEntityRule = z.infer<typeof LegalEntityRule>;

const SOURCEABLE = ['amount', 'ownContribution', 'deadlines', 'whoMayApply'] as const;

export const programmeSchema = z
  .object({
    /** kebab-case slug; equals the row id. */
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    /** As the operator writes it. */
    name: z.string().min(1),
    operator: z.string().min(1),
    level: ProgrammeLevel,
    /** Where it applies, in the operator's words: "Schweiz", "Kanton Zürich". */
    area: z.string().min(1),
    /** The programme's own page. */
    url: httpsUrl,
    /** What it funds. The quote is the sentence; the value a short label. */
    funds: sourced(z.string().min(1)),
    /** Who may apply, verbatim, and what that means for a legal entity. */
    whoMayApply: sourced(
      z.object({ stated: z.string().min(1), legalEntity: LegalEntityRule }).strict(),
    ).optional(),
    instrument: z.enum(['grant', 'loan', 'voucher', 'other']),
    amount: sourced(z.string().min(1)).optional(),
    ownContribution: sourced(z.string().min(1)).optional(),
    deadlines: sourced(z.string().min(1)).optional(),
    /** Field → why it is not stated here. */
    notSourced: z.partialRecord(z.enum(SOURCEABLE), z.string().min(1)).default({}),
  })
  .strict()
  .superRefine((p, ctx) => {
    for (const field of SOURCEABLE) {
      const has = p[field] !== undefined;
      const why = p.notSourced[field] !== undefined;
      if (has === why) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: has
            ? `${field} is sourced and also listed as not sourced`
            : `${field} is neither sourced nor explained in notSourced`,
        });
      }
    }
  });

export type Programme = z.infer<typeof programmeSchema>;

export const programmeSeedFileSchema = z
  .object({
    /** Who read the pages, and how. */
    curation: z.string().min(1),
    readAt: isoDate,
    programmes: z.array(programmeSchema).min(1),
    /** Programmes looked for and not entered, with the reason. */
    dropped: z.array(z.object({ name: z.string(), reason: z.string() }).strict()).default([]),
  })
  .strict();
