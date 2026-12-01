/**
 * A raise: one thing an organisation wants money for.
 *
 * An organisation is not funded; something it wants to do is, for an amount,
 * with one kind of money. One organisation has several (Heidi: checking every
 * line with native speakers; the listening lab). Until this existed there was
 * one profile per organisation and nowhere to say what the money is for.
 *
 * Stored as `org_content['raises']`, the organisation's own statement. An
 * amount may be missing, and then its reason is stored: a missing value stays
 * empty with its reason, it is never filled in to make a form pass.
 */

import { z } from 'zod';

/** The kinds of money an organisation can take for a raise. */
export const INSTRUMENTS = ['grant', 'donation', 'loan', 'equity'] as const;
export const instrumentSchema = z.enum(INSTRUMENTS);
export type Instrument = z.infer<typeof instrumentSchema>;

export const INSTRUMENT_LABELS: Record<Instrument, string> = {
  grant: 'Förderbeitrag',
  donation: 'Spende',
  loan: 'Darlehen',
  equity: 'Beteiligung',
};

export const RAISE_STATUSES = ['draft', 'open', 'closed'] as const;
export const raiseStatusSchema = z.enum(RAISE_STATUSES);
export type RaiseStatus = z.infer<typeof raiseStatusSchema>;

export const RAISE_STATUS_LABELS: Record<RaiseStatus, string> = {
  draft: 'Entwurf',
  open: 'Offen',
  closed: 'Abgeschlossen',
};

export const raiseIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'expected a kebab-case id')
  .max(60);

export const raiseSchema = z
  .object({
    id: raiseIdSchema,
    title: z.string().trim().min(3).max(120),
    /** What the money pays for, in the organisation's words. */
    purpose: z.string().trim().min(10).max(2000),
    amount: z
      .object({
        currency: z.enum(['CHF', 'EUR', 'USD']),
        value: z.number().int().positive(),
      })
      .strict()
      .optional(),
    /** Why there is no amount yet. Required exactly when `amount` is absent. */
    amountOpenBecause: z.string().trim().min(3).max(300).optional(),
    instruments: z.array(instrumentSchema).min(1),
    status: raiseStatusSchema,
    /** ISO date the raise was written down. */
    createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict()
  .superRefine((r, ctx) => {
    if (!r.amount && !r.amountOpenBecause) {
      ctx.addIssue({
        code: 'custom',
        path: ['amountOpenBecause'],
        message: 'Ohne Betrag braucht es den Grund, warum er noch offen ist',
      });
    }
    if (r.amount && r.amountOpenBecause) {
      ctx.addIssue({
        code: 'custom',
        path: ['amountOpenBecause'],
        message: 'Ein Betrag und ein Grund für einen fehlenden Betrag schliessen sich aus',
      });
    }
    if (new Set(r.instruments).size !== r.instruments.length) {
      ctx.addIssue({ code: 'custom', path: ['instruments'], message: 'doppelt genannt' });
    }
  });

export type Raise = z.infer<typeof raiseSchema>;

export const raisesBlockSchema = z
  .object({ raises: z.array(raiseSchema) })
  .strict()
  .superRefine((v, ctx) => {
    const seen = new Set<string>();
    for (const [i, r] of v.raises.entries()) {
      if (seen.has(r.id)) {
        ctx.addIssue({ code: 'custom', path: ['raises', i, 'id'], message: `duplicate ${r.id}` });
      }
      seen.add(r.id);
    }
  });

export type RaisesBlock = z.infer<typeof raisesBlockSchema>;
