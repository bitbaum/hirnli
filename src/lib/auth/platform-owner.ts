/**
 * The platform owner is never locked out.
 *
 * When the shared password in front of the tools was removed, the way in
 * became an account that is a member of the organisation. Organisations that
 * were created by a migration, before accounts existed, have no member at all,
 * so nobody could enter them, and nobody held the operator role that changes
 * the shared register. Fixing that used to mean running two scripts on the
 * server by hand.
 *
 * Now the server names its owner once, in its environment
 * (`HIRNLI_OWNER_EMAIL`; never in the repository). When that person is signed
 * in with a VERIFIED address:
 *
 *   - they become the operator, and
 *   - they become owner of every organisation that has no member at all.
 *
 * It does NOT make them a member of an organisation that has members. The
 * operator runs the register; a customer's workspace is entered by invitation
 * like anybody else's (docs/PRODUCT.md, "Roles").
 *
 * Idempotent, and nothing happens when the variable is unset. The address must
 * be verified because an unverified account proves nothing about who typed it:
 * without that, registering with the owner's address before the owner does
 * would hand over the platform.
 */

import { eq, isNull } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { member, organization, user } from '@/lib/db/auth-schema';
import { OPERATOR_ROLE } from './roles';

type SessionUser = { id: string; email?: string | null; emailVerified?: boolean | null };

/** The configured owner address, normalised, or null when none is set. */
export function ownerEmail(env: Record<string, string | undefined> = process.env): string | null {
  const raw = env.HIRNLI_OWNER_EMAIL?.trim().toLowerCase();
  return raw && raw.includes('@') ? raw : null;
}

/** Pure: is this signed-in person the platform owner? */
export function isPlatformOwner(
  u: SessionUser,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const owner = ownerEmail(env);
  if (!owner || !u.email) return false;
  return u.emailVerified === true && u.email.trim().toLowerCase() === owner;
}

/** Once per server process is enough to say it; the work itself is idempotent. */
const done = new Set<string>();

/**
 * Give the platform owner what they need to get in. Safe to call on every
 * request: after the first successful run for an account it costs nothing
 * until an ownerless organisation could exist again (a restart).
 */
export async function ensurePlatformOwner(u: SessionUser): Promise<void> {
  if (!isPlatformOwner(u) || done.has(u.id)) return;

  const [account] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, u.id))
    .limit(1);
  if (!account) return;

  let becameOperator = false;
  if (account.role !== OPERATOR_ROLE) {
    await db.update(user).set({ role: OPERATOR_ROLE }).where(eq(user.id, u.id));
    becameOperator = true;
  }

  // Organisations nobody can enter: no member row at all.
  const ownerless = await db
    .select({ id: organization.id, slug: organization.slug })
    .from(organization)
    .leftJoin(member, eq(member.organizationId, organization.id))
    .where(isNull(member.id));

  for (const org of ownerless) {
    await db.insert(member).values({
      id: `mem_${crypto.randomUUID()}`,
      organizationId: org.id,
      userId: u.id,
      role: 'owner',
      createdAt: new Date(),
    });
  }

  done.add(u.id);
  if (becameOperator || ownerless.length > 0) {
    // The slugs, never the address.
    console.warn(
      `[platform-owner] operator: ${becameOperator ? 'granted' : 'already'}; ` +
        `owner of ownerless organisations: ${ownerless.map((o) => o.slug).join(', ') || 'none'}`,
    );
  }
}
