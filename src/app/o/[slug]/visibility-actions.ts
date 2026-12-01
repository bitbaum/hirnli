'use server';

/**
 * Publishing an organisation, or taking it back.
 *
 * An owner's decision (docs/PRODUCT.md, "Roles"): only an owner of THIS
 * organisation, checked here from the session, not from the page that showed
 * the button. Nothing else changes: no row is deleted, share links keep
 * working, members keep the workspace.
 */

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { getOrgAccess } from '@/lib/auth/access';
import { roleAtLeast } from '@/lib/auth/roles';
import { db } from '@/lib/db/client';
import { orgProfiles } from '@/lib/db/schema';
import { orgVisibilitySchema } from '@/lib/tenant/visibility';

export type VisibilityState = { error?: string; saved?: 'public' | 'private' };

export async function setVisibility(
  _prev: VisibilityState,
  formData: FormData,
): Promise<VisibilityState> {
  const access = await getOrgAccess(String(formData.get('orgSlug') ?? ''));
  if (!access) return { error: 'Kein Zugriff auf diese Organisation.' };
  if (!roleAtLeast(access.role, 'owner')) {
    return { error: 'Nur Inhaberinnen und Inhaber können die Seite veröffentlichen.' };
  }
  const wanted = orgVisibilitySchema.safeParse(formData.get('visibility'));
  if (!wanted.success) return { error: 'Unbekannte Einstellung.' };
  // Publishing shows the organisation to everybody. The box is the owner
  // saying they read what that means; a stray click is not consent.
  if (wanted.data === 'public' && formData.get('confirm') !== 'on') {
    return { error: 'Bitte bestätigen, dass die Seite für alle sichtbar werden soll.' };
  }

  await db
    .update(orgProfiles)
    .set({ visibility: wanted.data, updatedAt: new Date() })
    .where(eq(orgProfiles.orgId, access.orgSlug));

  revalidatePath(`/o/${access.orgSlug}`);
  revalidatePath(`/o/${access.orgSlug}/seite`, 'layout');
  return { saved: wanted.data };
}
