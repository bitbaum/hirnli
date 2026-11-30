/**
 * Platform chrome — the product's own identity, distinct from any tenant.
 *
 * It used to link to the first customer's live site as a proof of concept,
 * resolved by a hard-coded id. A product page that names one customer is not
 * the product's identity, it is that customer's; and it made the platform
 * surface unrenderable without that particular tenant existing.
 */

import Link from 'next/link';
import { SiteFooter } from '@bitbaum/sitekit/react';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import { LanguageToggle } from '@/components/layout/LanguageToggle';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { AppMasthead } from '@/components/layout/AppMasthead';
import { AccountControl } from '@/components/layout/AccountControl';
import { getSession } from '@/lib/auth/access';
import { getTranslations } from 'next-intl/server';

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  // The product pages are public; a signed-in person gets the account menu.
  // Accounts being unavailable must not take the product page down with them.
  const session = await getSession().catch(() => null);
  const t = await getTranslations('common');
  const user = session
    ? { name: session.user.name, email: session.user.email, image: session.user.image }
    : null;
  return (
    <>
      <AppMasthead
        name={PLATFORM_BRAND.name}
        tagline={PLATFORM_BRAND.tagline}
        // The product pages are few and the brand leads to them: a one-entry
        // menu naming the brand again would only repeat it.
        navItems={[]}
        actions={
          <>
            <LanguageToggle />
            <ThemeToggle />
            <AccountControl user={user} />
          </>
        }
      />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {children}
      </main>
      <SiteFooter
        appearance="application"
        chrome={{
          name: PLATFORM_BRAND.name,
          tagline: PLATFORM_BRAND.tagline,
          footerNote: t('footerNote'),
        }}
        Link={Link}
      />
    </>
  );
}
