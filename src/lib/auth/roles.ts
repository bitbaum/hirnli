/**
 * Role policy — pure, and deliberately free of imports.
 *
 * This lives apart from `access.ts` because that module reaches for the
 * database, and a question as load-bearing as "does this role grant that?"
 * should be answerable without one. Testing the policy previously required a
 * DATABASE_URL, which is a good sign the two were tangled.
 */

/** Least → most privileged. The order IS the policy; `roleAtLeast` reads it. */
export const ORG_ROLES = ['member', 'admin', 'owner'] as const;

export type OrgRole = (typeof ORG_ROLES)[number];

/** Is `role` at least `required`? */
export function roleAtLeast(role: OrgRole, required: OrgRole): boolean {
  return ORG_ROLES.indexOf(role) >= ORG_ROLES.indexOf(required);
}

/**
 * Coerce a role string from the database into a known role.
 *
 * Anything unrecognised — a role a newer Better Auth version introduced, a
 * typo in a seed — becomes the LEAST privileged, never the most. Failing open
 * here would hand an owner's rights to a value nobody meant to write.
 */
export function normalizeRole(raw: string): OrgRole {
  return (ORG_ROLES as readonly string[]).includes(raw) ? (raw as OrgRole) : 'member';
}

/**
 * May `actor` hand out `target`?
 *
 * Only an owner creates another owner. Without this an admin could invite
 * themselves — or a confederate — as owner and outrank the person who appointed
 * them, which makes "admin" and "owner" the same role with two names.
 */
export function mayGrantRole(actor: OrgRole, target: OrgRole): boolean {
  if (!roleAtLeast(actor, 'admin')) return false;
  return target === 'owner' ? actor === 'owner' : true;
}

/**
 * Would removing this member leave the organisation with no owner?
 *
 * An ownerless organisation cannot admit anyone or change anything again, and
 * there is no support desk to undo it. Cheaper to refuse than to repair.
 */
export function isLastOwner(roles: readonly OrgRole[], removing: OrgRole): boolean {
  return removing === 'owner' && roles.filter((r) => r === 'owner').length <= 1;
}

/**
 * The account role (`users.role`) that may change the shared register of
 * funders. Not an organisation role: see `requireOperator` in require.ts.
 */
export const OPERATOR_ROLE = 'operator';
