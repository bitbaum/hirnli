#!/usr/bin/env tsx
/**
 * Show or hide an organisation's public pages.
 *
 *   private  a workspace for its members; its host serves no pages
 *   public   its host serves its showcase
 *
 * Nothing else changes: no row is deleted, share links keep working, members
 * keep their workspace. See docs/PRODUCT.md, "Private unless published".
 *
 * Usage:
 *   DATABASE_URL=… pnpm exec tsx scripts/set-visibility.ts <org> private|public
 *   DATABASE_URL=… pnpm exec tsx scripts/set-visibility.ts <org> private|public --write
 *
 * Without --write it only says what it would do.
 */

import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { orgProfiles } from '../src/lib/db/schema';
import { orgVisibilitySchema, parseVisibility } from '../src/lib/tenant/visibility';

async function main() {
  const [orgId, wanted] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const write = process.argv.includes('--write');
  const visibility = orgVisibilitySchema.safeParse(wanted);
  if (!orgId || !visibility.success) {
    console.error('Usage: set-visibility.ts <org> private|public [--write]');
    process.exit(1);
  }

  const rows = await db
    .select({ visibility: orgProfiles.visibility })
    .from(orgProfiles)
    .where(eq(orgProfiles.orgId, orgId))
    .limit(1);
  if (rows.length === 0) {
    console.error(`No organisation '${orgId}'.`);
    process.exit(1);
  }

  const current = parseVisibility(rows[0].visibility);
  if (current === visibility.data) {
    console.log(`'${orgId}' is already ${current}. Nothing to do.`);
    process.exit(0);
  }
  if (!write) {
    console.log(`'${orgId}' is ${current}; would become ${visibility.data}. Add --write to do it.`);
    process.exit(0);
  }

  await db
    .update(orgProfiles)
    .set({ visibility: visibility.data, updatedAt: new Date() })
    .where(eq(orgProfiles.orgId, orgId));
  console.log(`'${orgId}' is now ${visibility.data}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
