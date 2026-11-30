/**
 * What a model is told about an organisation when it triages foundations for it.
 *
 * The triage prompts used to describe one organisation in their own text, so a
 * run for any other organisation judged its foundations by that one's work.
 * This block is the organisation's own (`org_content['triage-brief']`, authored
 * in `org-context/<org>/triage-brief.json`), and the prompt is built from it and
 * from the organisation's theme vocabulary (`scripts/lib/org-themes.ts`).
 *
 * Only what is true and built belongs in `about`: the model repeats it into
 * research notes, and research notes end up in a Gesuch.
 */

import { z } from 'zod';
import { themeIdSchema } from './theme';

export const triageBriefSchema = z
  .object({
    /** Who wrote this and from what, so a reader can judge it. */
    basis: z.string().min(1).optional(),
    /** Short lines: what the organisation is and does. */
    about: z.array(z.string().min(1)).min(1),
    /** Kinds of foundation that are no fit, each as one line. */
    notAFit: z.array(z.string().min(1)).default([]),
    /**
     * Per theme, when the model may assign it. A theme without a line here gets
     * one built from its keywords.
     */
    validation: z.record(themeIdSchema, z.string().min(1)).default({}),
  })
  .strict();

export type TriageBrief = z.infer<typeof triageBriefSchema>;
