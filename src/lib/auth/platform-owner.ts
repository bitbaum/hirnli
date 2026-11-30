/**
 * How the person who runs the platform gets in. Nobody is locked out, and
 * nobody is promoted by an address.
 *
 * When the shared password in front of the tools was removed, the way in
 * became an account. Two things were then missing: organisations created by a
 * migration, before accounts existed, have no member at all, so nobody could
 * enter them; and nobody held the role that changes the shared register.
 *
 * The fleet's rule (bitbaum/fleet AGENTS.md, "The back office"):
 *
 *   1. Access is a ROLE on the account, in this app's `users` table, from
 *      `@bitbaum/accountkit/auth/roles` (`admin` runs the product). Never an
 *      address in code or in an env file.
 *   2. The first admin is named when the product is deployed. Until the
 *      deploy does that, a product may offer one button that mails a signed,
 *      one-hour link to the configured owner address.
 *
 * This file is that button, the same shape as Heidi's
 * (`bitbaum/heidi` `lib/domain/owner/link.ts`). A signed-in account asks; the
 * link goes to the owner mailbox (`OWNER_EMAILS`, in the server's environment,
 * the same name Heidi uses); whoever opens it there, signed in as the account
 * that asked, makes THAT account an admin. Holding the owner mailbox is the
 * proof. The account's own address proves nothing and is never compared: a
 * sign-in through OrangeCat carries an address OrangeCat made up, and an
 * unverified address is whatever somebody typed.
 *
 * An admin runs the register. They are NOT thereby a member of every
 * organisation: the grant adds them only to organisations that have no member
 * at all (docs/PRODUCT.md, "Roles").
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { eq, isNull } from 'drizzle-orm';
import { isRole, type Role } from '@bitbaum/accountkit/auth';
import { db } from '@/lib/db/client';
import { member, organization, user } from '@/lib/db/auth-schema';

/** The role that runs the platform: the fleet's `admin`. */
export const PLATFORM_ADMIN_ROLE: Role = 'admin';

export function isPlatformAdmin(role: unknown): boolean {
  return isRole(role) && role === PLATFORM_ADMIN_ROLE;
}

const LABEL = 'owner-link';
export const LINK_TTL_MS = 60 * 60 * 1000;

type Env = Record<string, string | undefined>;

/** The owner mailboxes the server names, normalised. Empty when none is set. */
export function ownerMailboxes(env: Env = process.env): string[] {
  return (env.OWNER_EMAILS ?? '')
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .filter((a) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a));
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', `${secret}:${LABEL}`).update(payload).digest('base64url');
}

/** A link for one account, good for an hour. Signed under its own label. */
export function ownerLinkToken(userId: string, now: Date, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ a: userId, e: now.getTime() + LINK_TTL_MS }),
  ).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

/** The account a genuine, unexpired link names; null for anything else. */
export function readOwnerLinkToken(
  token: string | null | undefined,
  now: Date,
  secret: string,
): string | null {
  if (!token || !secret) return null;
  const [payload, mac] = token.split('.');
  if (!payload || !mac) return null;
  const want = Buffer.from(sign(payload, secret));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const { a, e } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      a?: unknown;
      e?: unknown;
    };
    if (typeof a !== 'string' || !a || typeof e !== 'number' || now.getTime() > e) return null;
    return a;
  } catch {
    return null;
  }
}

/** «c•••@example.org»: enough to know which mailbox to open, not to read it off the page. */
export function maskAddress(address: string): string {
  const [name, domain] = address.split('@');
  return `${name.slice(0, 1)}•••@${domain}`;
}

export type OwnerGrant = { becameAdmin: boolean; entered: string[] };

/**
 * Make this account the platform's admin, and the owner of every organisation
 * nobody can enter. Idempotent. Called only after a link from the owner
 * mailbox was opened by the account it names, or by the operator's script.
 */
export async function grantPlatformOwner(userId: string): Promise<OwnerGrant | null> {
  const [account] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!account) return null;

  const becameAdmin = !isPlatformAdmin(account.role);
  if (becameAdmin) {
    await db.update(user).set({ role: PLATFORM_ADMIN_ROLE }).where(eq(user.id, userId));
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
      userId,
      role: 'owner',
      createdAt: new Date(),
    });
  }

  const entered = ownerless.map((o) => o.slug);
  // The slugs, never an address.
  console.warn(
    `[platform-owner] admin: ${becameAdmin ? 'granted' : 'already'}; ` +
      `owner of ownerless organisations: ${entered.join(', ') || 'none'}`,
  );
  return { becameAdmin, entered };
}
