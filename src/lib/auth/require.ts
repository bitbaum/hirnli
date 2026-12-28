/**
 * The one gate in front of an organisation's tools and data.
 *
 * Until 2026-11-30 the tools and every data route sat behind one shared HTTP
 * Basic password checked in the middleware, and no handler asked who was
 * calling. The organisation came from the Host header, so the password opened
 * every organisation's data.
 *
 * Now the tools and the data routes live in the WORKSPACE, `/o/<slug>/…`, on
 * the platform's host: one account, many organisations, the organisation in
 * the URL. A request acts for that organisation only if a signed-in person is
 * a member of it. A page sends everyone else to sign in; a data route answers
 * 401 or 403. An organisation's own host serves only its public site.
 *
 * EVERY page asks, as its first statement, and so does its `generateMetadata`.
 * The workspace layout asks too, but a layout does not gate its pages: Next
 * renders the page beside the layout, so a redirect thrown by the layout alone
 * left the page's own output in the response. From 2026-11-30 to 2026-12-28 the
 * layout was the only place that asked, and the members' pages went out to
 * signed-out visitors inside the redirect. A test now holds every page to the
 * guard (src/lib/auth/__tests__/every-workspace-page-is-gated.test.ts), and the
 * middleware turns away a request with no session cookie before it renders.
 *
 * Writes and model calls are also rate-limited per person through
 * @bitbaum/limitkit, so one account cannot flood an organisation's data or
 * spend its model budget.
 */

import { createElement, type ComponentType, type ReactElement } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { slidingWindow, toHeaders } from '@bitbaum/limitkit';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { user } from '@/lib/db/auth-schema';
import { getOrgAccess, getSession, type OrgAccess } from './access';
import { roleAtLeast, type OrgRole } from './roles';
import { isPlatformAdmin } from './platform-owner';
import { currentRequestPath, workspaceSlug } from '@/lib/tenant/resolve';

/**
 * What a guarded handler knows about its caller.
 *
 * `tenantOrgId` is the id every data table is scoped by (`org_profiles.org_id`,
 * equal to `organizations.slug`). It is NOT `orgId`, which is the account
 * system's row id for the organisation; scoping a query by that one would match
 * nothing, or worse, the wrong thing.
 */
export type OrgCaller = OrgAccess & { tenantOrgId: string };

type Denied = { status: 401 | 403 | 404; message: string };

async function resolveCaller(minRole: OrgRole): Promise<OrgCaller | Denied> {
  // Which organisation is this request for? Only a workspace URL can say:
  // outside `/o/<slug>/` there is no organisation to act for.
  const slug = await workspaceSlug();
  if (!slug) return { status: 404, message: 'Nicht gefunden' };

  const session = await getSession();
  if (!session) return { status: 401, message: 'Nicht angemeldet' };

  // Null for "no such organisation" and for "not a member" alike, so a
  // stranger cannot tell which organisations exist by guessing slugs.
  const access = await getOrgAccess(slug);
  if (!access || !roleAtLeast(access.role, minRole)) {
    return { status: 403, message: 'Kein Zugriff auf diese Organisation' };
  }
  // `organizations.slug` equals the org id used across the data tables.
  return { ...access, tenantOrgId: access.orgSlug };
}

/**
 * For a route handler. Returns the caller, or the response to send instead:
 *
 *   const caller = await requireOrgApi();
 *   if (caller instanceof NextResponse) return caller;
 *   const orgId = caller.tenantOrgId;
 */
export async function requireOrgApi(
  minRole: OrgRole = 'member',
): Promise<OrgCaller | NextResponse> {
  const caller = await resolveCaller(minRole);
  if ('status' in caller) {
    return NextResponse.json({ success: false, error: caller.message }, { status: caller.status });
  }
  return caller;
}

/**
 * For a page or layout, as its FIRST statement, before anything is read. Sends
 * a visitor who is not signed in to sign in and back; shows a member of another
 * organisation where their own are. Nothing after the call runs for either.
 */
export async function requireOrgPage(minRole: OrgRole = 'member'): Promise<OrgCaller> {
  const caller = await resolveCaller(minRole);
  if (!('status' in caller)) return caller;
  if (caller.status === 401) {
    const next = await currentRequestPath('/start');
    redirect(`/anmelden?next=${encodeURIComponent(next)}`);
  }
  redirect('/start');
}

/**
 * A page written for somewhere else, shown in the workspace to members only.
 *
 * The preview of an organisation's public pages (`/o/<slug>/seite/…`) is the
 * public pages themselves. A bare re-export ran them for anyone who asked, and
 * in the workspace they read whichever organisation the URL names, public or
 * private. Wrapped, the page is not rendered until the caller is shown to be a
 * member of that organisation.
 */
export function membersOnly(Page: ComponentType) {
  return async function MembersOnlyPage(): Promise<ReactElement> {
    await requireOrgPage();
    return createElement(Page);
  };
}

/** The same for such a page's `generateMetadata`: its title names the organisation. */
export function membersOnlyMetadata(generate: () => Metadata | Promise<Metadata>) {
  return async function generateMetadata(): Promise<Metadata> {
    await requireOrgPage();
    return generate();
  };
}

/** 120 writes a minute per person and organisation: far above any real use. */
const writeLimiter = slidingWindow({ limit: 120, windowMs: 60_000 });
/** Model calls cost money: 30 an hour per person and organisation. */
const modelLimiter = slidingWindow({ limit: 30, windowMs: 60 * 60_000 });

function limited(
  limiter: ReturnType<typeof slidingWindow>,
  caller: OrgCaller,
  kind: string,
): NextResponse | null {
  const result = limiter.check(`${kind}:${caller.tenantOrgId}:${caller.userId}`);
  if (result.allowed) return null;
  return NextResponse.json(
    { success: false, error: 'Zu viele Anfragen. Bitte später nochmals versuchen.' },
    { status: 429, headers: toHeaders(result) },
  );
}

/** Call after `requireOrgApi` in a handler that writes. Returns a 429 or null. */
export const limitWrite = (caller: OrgCaller) => limited(writeLimiter, caller, 'write');
/** Call after `requireOrgApi` in a handler that calls a model. */
export const limitModel = (caller: OrgCaller) => limited(modelLimiter, caller, 'model');

/**
 * The account role that may change the shared register.
 *
 * The register of funders is read by every organisation and owned by none
 * (docs/PARTIES.md). A member may write what their own organisation thinks of
 * a funder; what a funder IS, for everybody, is changed only by the platform's
 * operator. Before there were customers, anyone with the shared password could
 * edit or delete a register row every organisation reads.
 *
 * The operator is the fleet's `admin` role (`@bitbaum/accountkit/auth/roles`),
 * stored in `users.role`. The first one gets it through the owner link on the
 * account page (src/lib/auth/platform-owner.ts), or `scripts/set-operator.ts`.
 */
export async function isOperator(caller: OrgCaller): Promise<boolean> {
  const rows = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, caller.userId))
    .limit(1);
  return isPlatformAdmin(rows[0]?.role);
}

/** For a handler that changes the shared register. Returns a 403 or null. */
export async function requireOperator(caller: OrgCaller): Promise<NextResponse | null> {
  if (await isOperator(caller)) return null;
  return NextResponse.json(
    {
      success: false,
      error:
        'Angaben im gemeinsamen Register kann nur die Plattform ändern. Die eigene Bewertung einer Stiftung können Sie speichern.',
    },
    { status: 403 },
  );
}
