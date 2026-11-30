/**
 * Make an existing account the platform's operator, or take that away.
 *
 *   npx tsx scripts/set-operator.ts <email>            # shows what would change
 *   npx tsx scripts/set-operator.ts <email> --write
 *   npx tsx scripts/set-operator.ts <email> --remove --write
 *
 * The operator is the only account that may change the shared register of
 * funders (src/lib/auth/require.ts, `requireOperator`). Being an owner of an
 * organisation does not make someone the operator: the register is read by
 * every organisation and owned by none.
 *
 * The account must already exist; this never creates one. A dry run unless
 * `--write` is given.
 */

import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { user } from '../src/lib/db/auth-schema';
import { PLATFORM_ADMIN_ROLE as OPERATOR_ROLE } from '../src/lib/auth/platform-owner';

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const remove = args.includes('--remove');
  const email = args.find((a) => !a.startsWith('--'));
  if (!email) throw new Error('usage: set-operator.ts <email> [--remove] [--write]');

  const rows = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, email));
  if (rows.length === 0)
    throw new Error(`No account with the address ${email}. It must register first.`);

  const next = remove ? 'customer' : OPERATOR_ROLE;
  console.log(`${email}: role '${rows[0].role}' -> '${next}'`);
  if (rows[0].role === next) {
    console.log('Nothing to change.');
  } else if (!write) {
    console.log('DRY RUN. Pass --write to change it.');
  } else {
    await db.update(user).set({ role: next }).where(eq(user.id, rows[0].id));
    console.log('Changed.');
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
