/**
 * The tenant chrome's footer, on @bitbaum/sitekit's application footer.
 *
 * It names the tenant this site belongs to and links to that tenant's own
 * website, read from its profile. It once named, and linked to, the first
 * tenant on every tenant's pages.
 */

import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SiteFooter } from '@bitbaum/sitekit/react';
import { BRAND_NAME } from '@/lib/config/nav';
import { getTenant } from '@/lib/tenant/resolve';

export default async function Footer() {
  const t = await getTranslations('footer');
  const tenant = await getTenant();
  const tagline = t('tagline', { org: tenant.name });

  return (
    <SiteFooter
      appearance="application"
      chrome={{ name: BRAND_NAME, tagline, footerNote: tagline }}
      Link={Link}
      links={
        tenant.website ? [{ href: tenant.website, label: new URL(tenant.website).hostname }] : []
      }
    />
  );
}
