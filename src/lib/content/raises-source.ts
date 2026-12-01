/**
 * An organisation's raises, from `org_content['raises']`.
 *
 * No block means no raise has been written down, which is an ordinary state
 * and reads as an empty list.
 */

import { raisesBlockSchema, type Raise } from '@/lib/schemas/raise';
import { getOrgContent } from './org-content';

export async function getRaises(orgId?: string): Promise<Raise[]> {
  const block = await getOrgContent('raises', raisesBlockSchema, orgId ? { orgId } : {});
  return block?.raises ?? [];
}
