/**
 * GET: this organisation's Vorhaben, for the forms that let an application
 * name one. Read only; Vorhaben are written on the Vorhaben page.
 */

import { NextResponse } from 'next/server';
import { requireOrgApi } from '@/lib/auth/require';
import { getRaises } from '@/lib/content/raises-source';
import { apiError } from '@/lib/api/route-helpers';
import { API_ERR_LOAD } from '@/lib/utils/errors';

export async function GET() {
  const caller = await requireOrgApi();
  if (caller instanceof NextResponse) return caller;
  try {
    const raises = await getRaises(caller.tenantOrgId);
    return NextResponse.json({
      success: true,
      data: raises.map(({ id, title, status, amount, amountOpenBecause }) => ({
        id,
        title,
        status,
        amount: amount ?? null,
        amountOpenBecause: amountOpenBecause ?? null,
      })),
    });
  } catch (error) {
    return apiError('GET /api/raises', error, API_ERR_LOAD);
  }
}
