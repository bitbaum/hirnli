/**
 * Whether an organisation shows itself.
 *
 *   private  a workspace for its members and nothing else. Its host serves no
 *            pages; nobody outside can tell it exists. The default.
 *   public   its own host serves its showcase, written for a funder who is
 *            evaluating it.
 *
 * A share link is neither: one document behind a signed token, which works for
 * a private organisation too, because a private organisation still sends its
 * application to somebody. See docs/PRODUCT.md, "Private unless published".
 */

import { z } from 'zod';

export const orgVisibilitySchema = z.enum(['private', 'public']);
export type OrgVisibility = z.infer<typeof orgVisibilitySchema>;

/** Anything unreadable is private: the failure must not be "show it". */
export function parseVisibility(value: unknown): OrgVisibility {
  const parsed = orgVisibilitySchema.safeParse(value);
  return parsed.success ? parsed.data : 'private';
}
