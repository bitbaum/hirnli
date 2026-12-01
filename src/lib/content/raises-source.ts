/**
 * An organisation's raises, from `org_content['raises']`.
 *
 * No block means no raise has been written down, which is an ordinary state
 * and reads as an empty list.
 */

import { NextResponse } from 'next/server';
import { raisesBlockSchema, type Raise } from '@/lib/schemas/raise';
import { API_ERR_VALIDATION } from '@/lib/utils/errors';
import { getOrgContent } from './org-content';

export async function getRaises(orgId?: string): Promise<Raise[]> {
  const block = await getOrgContent('raises', raisesBlockSchema, orgId ? { orgId } : {});
  return block?.raises ?? [];
}

/**
 * For a route that stores a raise id: a 422 when the id names none of THIS
 * organisation's Vorhaben, else null.
 *
 * `fundraising_applications.raise_id` is not a foreign key (the Vorhaben are
 * JSON in org_content), so this check is the only thing that keeps an
 * application from pointing at nothing, or at another organisation's Vorhaben.
 */
export async function rejectUnknownRaise(
  raiseId: string | null | undefined,
  orgId: string,
): Promise<NextResponse | null> {
  if (!raiseId) return null;
  const raises = await getRaises(orgId);
  if (raises.some((r) => r.id === raiseId)) return null;
  return NextResponse.json(
    { success: false, error: API_ERR_VALIDATION, details: { raiseId: ['Unbekanntes Vorhaben'] } },
    { status: 422 },
  );
}
