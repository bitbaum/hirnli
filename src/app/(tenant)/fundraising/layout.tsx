/**
 * The tools are an organisation's workspace: members only.
 *
 * Every page under /fundraising is covered by this one check, so a new page
 * added below is protected by existing, not by remembering. A visitor who is
 * not signed in is sent to sign in and back to the page they asked for; a
 * signed-in person who is not a member of this organisation is sent to their
 * own organisations.
 *
 * This replaced one shared password in the middleware that opened every
 * organisation's tools (src/lib/auth/require.ts).
 */

import { requireOrgPage } from '@/lib/auth/require';

export default async function FundraisingLayout({ children }: { children: React.ReactNode }) {
  await requireOrgPage();
  return <>{children}</>;
}
