/**
 * Typed client for the workspace's Vorhaben list.
 */

import type { Raise } from '@/lib/schemas/raise';
import { apiFetch, type BaseApiResponse } from './client-fetch';
import { workspaceApiBase } from '@/lib/tenant/workspace-path';

export type RaiseOption = Pick<Raise, 'id' | 'title' | 'status'> & {
  amount: Raise['amount'] | null;
  amountOpenBecause: string | null;
};

export function getRaiseOptions(): Promise<BaseApiResponse<RaiseOption[]>> {
  return apiFetch<RaiseOption[]>(`${workspaceApiBase()}/api/raises`);
}
