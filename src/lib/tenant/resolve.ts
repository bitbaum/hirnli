/**
 * The one place that reads a tenant. Every other module asks this.
 *
 * DRY is the point: 83 files once imported a compile-time constant naming one
 * customer, which is why the app could serve exactly one organisation.
 * Replacing that with 83 direct queries would trade one problem for a worse
 * one, so this is the single reader — request-cached, validated once, typed
 * from the schema.
 *
 * Which tenant? The middleware resolves the Host and publishes `x-org-id`.
 * Reading it here rather than at each call site keeps "how a request finds its
 * tenant" in one file, so the answer can change (path segment, custom domain,
 * membership) without touching consumers.
 */

import { cache } from 'react';
import { parseVisibility, type OrgVisibility } from './visibility';
import { TENANT_HOST_HEADER, TENANT_PATH_HEADER } from './registry';
import { safeNextPath } from '@/lib/auth/next-path';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { orgDomains, orgProfiles } from '@/lib/db/schema';
import { parseBranding, parseTenant, type Tenant, type TenantBranding } from './profile';

/** Load one tenant by org id. Cached per request; throws if absent or invalid. */
export const getTenantById = cache(async (orgId: string): Promise<Tenant> => {
  const rows = await db
    .select({ profile: orgProfiles.profile, branding: orgProfiles.branding })
    .from(orgProfiles)
    .where(eq(orgProfiles.orgId, orgId))
    .limit(1);

  const row = rows[0];
  if (!row) {
    // Loud on purpose. A missing tenant silently falling back to another
    // organisation's identity would put one customer's name on another's
    // Gesuch — the failure this whole layer exists to make impossible.
    throw new Error(`No org_profiles row for "${orgId}".`);
  }

  try {
    return parseTenant(row.profile);
  } catch (err) {
    throw new Error(
      `org_profiles["${orgId}"].profile does not match the tenant schema: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
});

/**
 * Which organisation is this request acting as? Just the id.
 *
 * Separate from `getTenant()` on purpose. Scoping a query needs the id and
 * nothing else, and reading a whole profile from the database to build a
 * `WHERE` clause would be a needless round-trip on the hot path. It also keeps
 * one answer to "how does a request find its org", so that answer can change
 * without touching the places that merely scope by it.
 *
 * `x-org-id` is published by middleware from the Host. The default covers code
 * running outside a request scope (build-time metadata, scripts).
 */
/**
 * The organisation named in a workspace URL, `/o/<slug>/…`, or null.
 *
 * The workspace is where a signed-in person works for one of their
 * organisations: one account, many organisations, the choice in the URL. The
 * path header is written by the middleware from the request itself and
 * overwrites any inbound value, so it can be trusted to be the path asked for.
 * Naming an organisation here grants nothing: every workspace page and route
 * checks membership (src/lib/auth/require.ts).
 */
export const workspaceSlug = cache(async (): Promise<string | null> => {
  const path = (await headers()).get(TENANT_PATH_HEADER) ?? '';
  const match = /^\/o\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/|$)/.exec(path);
  return match ? match[1] : null;
});

/** Where share links live: `src/app/(share)/gesuch/share/[token]`. */
const SHARE_PATH_PREFIX = '/gesuch/share/';

/** Which organisation a host belongs to, and whether it shows itself. */
const orgOfHost = cache(
  async (host: string): Promise<{ orgId: string; visibility: OrgVisibility } | null> => {
    const rows = await db
      .select({ orgId: orgDomains.orgId, visibility: orgProfiles.visibility })
      .from(orgDomains)
      .innerJoin(orgProfiles, eq(orgProfiles.orgId, orgDomains.orgId))
      .where(eq(orgDomains.host, host))
      .limit(1);
    const row = rows[0];
    return row ? { orgId: row.orgId, visibility: parseVisibility(row.visibility) } : null;
  },
);

/**
 * The organisation this HOST belongs to, private or not, or null.
 *
 * For the two things a private organisation's host still answers: a share
 * link (one document, behind its own signed token) and the redirect of old
 * tool links into the workspace. Anything that renders the organisation's
 * public pages uses getTenant(), which a private organisation does not pass.
 */
export const getHostOrgIdAnyVisibility = cache(async (): Promise<string | null> => {
  const host = (await headers()).get(TENANT_HOST_HEADER);
  if (!host) return null;
  return (await orgOfHost(host))?.orgId ?? null;
});

const resolveOrgId = cache(async (): Promise<string | null> => {
  // A workspace URL says which organisation it is for. That wins over the
  // host: the workspace lives on the platform's host, which is no
  // organisation's site.
  const fromPath = await workspaceSlug();
  if (fromPath) {
    const rows = await db
      .select({ orgId: orgProfiles.orgId })
      .from(orgProfiles)
      .where(eq(orgProfiles.orgId, fromPath))
      .limit(1);
    return rows[0]?.orgId ?? null;
  }

  const host = (await headers()).get(TENANT_HOST_HEADER);

  if (!host) {
    // No fallback. `?? DEFAULT_TENANT_ID` used to sit here, which meant an
    // unrecognised Host — a stray domain, a probe, a not-yet-mapped customer —
    // silently rendered the first tenant's site, and any query it scoped went
    // to that tenant's data. The failure mode of tenant resolution must not be
    // "serve somebody".
    throw new Error(
      'No tenant host on the request. Middleware publishes it; code running ' +
        'outside a request scope must pass an explicit org id instead.',
    );
  }

  const hostOrg = await orgOfHost(host);
  // A private organisation has a workspace and no public site. Its host then
  // answers like a host nobody registered: with the product's own page, which
  // says nothing about whether the organisation exists.
  //
  // One path is exempt: a share link. It is one document behind its own signed
  // token, sent by the organisation to one reader, and a private organisation
  // still has to be able to send its application to somebody.
  const path = (await headers()).get(TENANT_PATH_HEADER) ?? '';
  const shows = hostOrg?.visibility === 'public' || path.startsWith(SHARE_PATH_PREFIX);
  const orgId = hostOrg && shows ? hostOrg.orgId : undefined;
  if (!orgId) {
    // A host nobody has registered is not a tenant — so serve the PRODUCT, not
    // a customer. This is the third possible answer and the only correct one:
    //
    //   fall back to a tenant  → what it used to do. A stray domain, a probe
    //                            or a not-yet-mapped customer rendered the
    //                            first customer's site and scoped its queries
    //                            to that customer's data.
    //   throw                  → honest, but a 500. The deploy health check
    //                            curls `http://localhost:PORT/`, whose Host is
    //                            not a registered domain, so the first version
    //                            of this change failed its own deploy and was
    //                            automatically rolled back.
    //   redirect to the platform → an unknown host gets the product's own
    //                            page. Names no customer, leaks nothing, and
    //                            is a truthful answer to "what is this host?".
    return null;
  }
  return orgId;
});

/**
 * The tenant this request acts as. An unresolved host is sent to the platform
 * page, which is correct for anything a TENANT renders.
 */
export const getCurrentOrgId = cache(async (): Promise<string> => {
  const orgId = await resolveOrgId();
  if (!orgId) redirect(PLATFORM_BRAND.marketingPath);
  return orgId;
});

/** The tenant this request is acting as, with identity loaded. */
export const getTenant = cache(async (): Promise<Tenant> => {
  return getTenantById(await getCurrentOrgId());
});

/**
 * The tenant, or null when this host is not one — no redirect.
 *
 * Anything the PLATFORM renders must use this. The platform host is
 * deliberately absent from `org_domains`, so `getTenant()` redirects there,
 * and in `generateMetadata` that redirect is close to invisible: the page body
 * streams first, so the response commits 200 with the real HTML and the
 * redirect only reaches the client afterwards, inside the RSC stream. `curl`
 * sees a working page and a browser is bounced to `/plattform`.
 *
 * That is how sign-up became unreachable from the product's own front door
 * while every status check stayed green — `/registrieren` on the platform host
 * returned 200 with the form and no browser could ever show it.
 */
export const getTenantOrNull = cache(async (): Promise<Tenant | null> => {
  const orgId = await resolveOrgId();
  return orgId ? getTenantById(orgId) : null;
});

/**
 * How this request's tenant looks. Separate from getTenant() because chrome
 * needs it on every page while most code never does, and because a tenant
 * without branding must render unbranded — never under another tenant's mark.
 */
export const getTenantBranding = cache(async (): Promise<TenantBranding> => {
  const orgId = await getCurrentOrgId();
  const rows = await db
    .select({ branding: orgProfiles.branding })
    .from(orgProfiles)
    .where(eq(orgProfiles.orgId, orgId))
    .limit(1);
  return parseBranding(rows[0]?.branding);
});

/**
 * Every tenant on the platform.
 *
 * For scheduled work that should cover all customers rather than one. Both
 * cron jobs used `DEFAULT_TENANT_ID`, so the data-quality report and the
 * deadline reminders ran for the first customer only — and silently, for
 * everybody else, never at all.
 */
export async function allTenantIds(): Promise<string[]> {
  const rows = await db.select({ orgId: orgProfiles.orgId }).from(orgProfiles);
  return rows.map((r) => r.orgId).sort();
}

/**
 * The path this request asked for, for a guard that needs to send someone back.
 *
 * Falls back to the given default when the header is absent — middleware does
 * not run on every rendering path, and a sign-in link to a plausible page beats
 * one that throws.
 */
export async function currentRequestPath(fallback: string): Promise<string> {
  const h = await headers();
  // Validated with the same rule the sign-in page uses. Middleware sets this
  // from the request, but the check belongs where the value is USED, not where
  // it happens to be produced — a second producer would otherwise inherit trust
  // nobody granted it.
  return safeNextPath(h.get(TENANT_PATH_HEADER), fallback);
}
