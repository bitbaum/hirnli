/**
 * Everything under /o/<slug>/ acts as ONE organisation, named in the URL.
 *
 * This layout asks who is calling before it draws the organisation's name and
 * menu. That protects the layout and nothing else: Next renders a page beside
 * its layout, not after it, so the redirect below does not stop the page. Every
 * page under here therefore starts with `requireOrgPage()` itself
 * (src/lib/auth/require.ts), and a test refuses one that does not
 * (src/lib/auth/__tests__/every-workspace-page-is-gated.test.ts). This file
 * used to say the guard here covered the pages; it did not, and from
 * 2026-11-30 to 2026-12-28 they went out to signed-out visitors.
 *
 * `getOrgAccess` returns null both for "not signed in" and "not a member" — we
 * redirect rather than 404 for the first, and treat the second the same way,
 * because confirming that an organisation exists would leak the customer list
 * to anyone guessing slugs.
 */

import { getThemeVocabulary } from '@/lib/content/themes-source';
import { redirect } from 'next/navigation';
import { getOrgAccess, getMyOrganizations, getSession } from '@/lib/auth/access';
import { currentRequestPath, getTenantBranding, getTenantById } from '@/lib/tenant/resolve';
import { TenantProvider } from '@/lib/tenant/TenantProvider';
import { SiteBaseProvider } from '@/lib/tenant/site-path';
import { sitePreviewBase } from '@/lib/tenant/site-path-rule';
import { OrgSwitcher } from '@/components/org/OrgSwitcher';
import { AppMasthead } from '@/components/layout/AppMasthead';
import { AccountControl } from '@/components/layout/AccountControl';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';

export default async function OrgLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await getSession();
  if (!session) {
    // Back to the page they asked for, not the section root. Someone following
    // "write your story" into sign-in used to land on the overview and have to
    // find the button again — in the very flow that exists because they have
    // nothing yet.
    const next = await currentRequestPath(`/o/${slug}`);
    redirect(`/anmelden?next=${encodeURIComponent(next)}`);
  }

  const access = await getOrgAccess(slug);
  if (!access) redirect('/start');

  // The tools read the organisation's identity with `useTenant()`. It is the
  // organisation in the URL, which the caller has just been shown to belong to.
  const [orgs, tenant, branding, themes] = await Promise.all([
    getMyOrganizations(),
    getTenantById(access.orgSlug),
    // On a workspace path this reads the branding of the organisation in the
    // URL (src/lib/tenant/resolve.ts), the same one as `access.orgSlug`.
    getTenantBranding(),
    // Its own themes, for the same reason: resolved from the URL.
    getThemeVocabulary(),
  ]);

  const base = `o/${access.orgSlug}`;

  // Four groups, not ten links in a row: at ten the row ran under the
  // organisation switcher on a laptop screen.
  const workspaceNav = [
    {
      label: 'Arbeit',
      items: [
        { path: base, label: 'Übersicht' },
        { path: `${base}/fundraising/vorhaben`, label: 'Vorhaben' },
        { path: `${base}/fundraising`, label: 'Fundraising' },
      ],
    },
    {
      label: 'Geldgeber',
      items: [
        { path: `${base}/fundraising/stiftungen`, label: 'Stiftungen' },
        { path: `${base}/fundraising/investoren`, label: 'Investoren' },
        { path: `${base}/fundraising/programme`, label: 'Öffentliche Programme' },
      ],
    },
    {
      label: 'Gesuche',
      items: [
        { path: `${base}/fundraising/gesuche`, label: 'Gesuche' },
        { path: `${base}/fundraising/applications`, label: 'Pipeline' },
      ],
    },
    {
      label: 'Organisation',
      items: [
        { path: `${base}/inhalte`, label: 'Inhalte' },
        // A funder speaks for a register entry and has no pages of its own.
        ...(access.kind === 'funder'
          ? []
          : [{ path: `${base}/seite`, label: 'Öffentliche Seite' }]),
        { path: `${base}/mitglieder`, label: 'Mitglieder' },
      ],
    },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <AppMasthead
        name={PLATFORM_BRAND.name}
        tagline={access.orgName}
        navItems={workspaceNav.flatMap((g) => g.items)}
        navGroups={workspaceNav}
        actions={
          <>
            <OrgSwitcher
              current={{ slug: access.orgSlug, name: access.orgName }}
              organizations={orgs}
            />
            <AccountControl
              user={{
                name: session.user.name,
                email: session.user.email,
                image: session.user.image,
              }}
            />
          </>
        }
      />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <TenantProvider tenant={tenant} branding={branding} themes={themes.themes}>
          {/* The organisation's public pages are previewed at /o/<slug>/seite.
              With this base a link written as `/wirkung` leads there from the
              tools and from the preview's own pages, instead of to a path the
              platform's host does not have (src/lib/tenant/site-path-rule.ts). */}
          <SiteBaseProvider base={sitePreviewBase(access.orgSlug)} workspaceSlug={access.orgSlug}>
            {children}
          </SiteBaseProvider>
        </TenantProvider>
      </main>
    </div>
  );
}
