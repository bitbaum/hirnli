/**
 * The organisation's public pages, previewed inside its workspace.
 *
 * A private organisation's own host serves nothing, so without this its
 * members could not see the pages they are writing. Every page below is the
 * public page itself, re-exported from `src/app/(tenant)`: what a member sees
 * here is what a visitor would see there.
 *
 * Membership is checked by the workspace layout above. That layout also
 * provides what the pages read: the tenant, its branding and themes
 * (`TenantProvider`, the same values the public layout passes) and the link
 * base `/o/<slug>/seite` (`SiteBaseProvider`), so links between the pages stay
 * inside the preview. Neither is provided a second time here.
 *
 * The public header and footer are not drawn: the workspace has its own. The
 * pages are listed instead, from the public menu's own source.
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getOrgAccess } from '@/lib/auth/access';
import { db } from '@/lib/db/client';
import { orgDomains, orgProfiles } from '@/lib/db/schema';
import { parseVisibility } from '@/lib/tenant/visibility';
import { unauthoredRoutes } from '@/lib/content/page-content';
import Callout from '@/components/ui/Callout';
import { LocaleNotice } from '@/components/layout/LocaleNotice';
import { SitePreviewNav } from '@/components/layout/SitePreviewNav';

/** Members only, and a copy of pages that have their own address when public. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SitePreviewLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const access = await getOrgAccess(slug);
  // The workspace layout already redirected; this satisfies the type. A funder
  // speaks for a register entry and has no public pages of its own.
  if (!access || access.kind === 'funder') notFound();

  const [[profileRow], [domain], hiddenHrefs] = await Promise.all([
    db
      .select({ visibility: orgProfiles.visibility })
      .from(orgProfiles)
      .where(eq(orgProfiles.orgId, access.orgSlug))
      .limit(1),
    db
      .select({ host: orgDomains.host })
      .from(orgDomains)
      .where(eq(orgDomains.orgId, access.orgSlug))
      .limit(1),
    // The organisation in the URL: on a workspace path that is the one this
    // resolves (src/lib/tenant/resolve.ts), as in the public layout.
    unauthoredRoutes(),
  ]);
  const isPublic = parseVisibility(profileRow?.visibility) === 'public';

  return (
    <>
      <Callout color={isPublic ? 'success' : 'primary'} className="mb-4 text-sm text-text-primary">
        {isPublic ? (
          <>
            Das ist Ihre öffentliche Seite
            {domain?.host ? (
              <>
                :{' '}
                <a
                  href={`https://${domain.host}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline"
                >
                  {domain.host}
                </a>
              </>
            ) : (
              '.'
            )}
          </>
        ) : (
          'Vorschau: So sähe Ihre öffentliche Seite aus. Sie ist privat, nur Mitglieder sehen sie.'
        )}
      </Callout>
      <SitePreviewNav hiddenHrefs={hiddenHrefs} />
      <LocaleNotice />
      {children}
    </>
  );
}
