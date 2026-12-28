import type { Metadata } from 'next';
import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { BRANDING } from '@/lib/config/branding';
import { getOrgAccess } from '@/lib/auth/access';
import { getTenantOrNull, workspaceSlug } from '@/lib/tenant/resolve';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import { inter } from './fonts';
import './globals.css';

const SITE_DESCRIPTION =
  'Alle Zahlen, alle Quellen, komplett nachvollziehbar: Finanzen, Wirkung und Strategie — plus Stiftungsrecherche und Gesuch-Generierung auf einer Plattform.';

export async function generateMetadata(): Promise<Metadata> {
  // Deliberately the NON-redirecting lookup. This layout wraps the platform
  // pages too — /registrieren, /anmelden, /plattform — and the platform host
  // is not a tenant. getTenant() would redirect them all to the marketing
  // page from inside metadata, after the body had already streamed as a 200.
  //
  // A workspace URL names an organisation, and naming one grants nothing: its
  // name goes into the title only for a member of it. Anyone else gets the
  // product's own title, so a guessed slug does not say whether an organisation
  // exists. This runs beside the pages, not before them, like every layout.
  const slug = await workspaceSlug();
  const tenant = slug && !(await getOrgAccess(slug)) ? null : await getTenantOrNull();
  const siteTitle = tenant
    ? `${tenant.name} — Transparentes Fundraising`
    : `${PLATFORM_BRAND.name} — ${PLATFORM_BRAND.tagline}`;

  return {
    // Absolute base for OG images and canonical URLs (link previews need
    // absolute URLs). Omitted for a tenant with no site of its own rather than
    // pointed at somebody else's domain, which is where every relative URL on
    // the page — including the OG image — would then resolve.
    metadataBase: tenant?.siteUrl ? new URL(tenant.siteUrl) : undefined,
    title: {
      default: siteTitle,
      template: `%s — ${BRANDING.siteName}`,
    },
    description: SITE_DESCRIPTION,
    openGraph: {
      type: 'website',
      siteName: BRANDING.siteName,
      title: siteTitle,
      description: SITE_DESCRIPTION,
      locale: 'de_CH',
    },
    twitter: {
      card: 'summary_large_image',
      title: siteTitle,
      description: SITE_DESCRIPTION,
    },
    icons: {
      icon: '/favicon.ico',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const t = await getTranslations('common');
  return (
    <html
      lang={locale === 'de' ? 'de-CH' : locale}
      className={inter.variable}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col antialiased">
        <NextIntlClientProvider>
          <ThemeProvider>
            <a href="#main-content" className="skip-link">
              {t('skipLink')}
            </a>
            {children}
          </ThemeProvider>
        </NextIntlClientProvider>

        {/* Loki feedback widget — env-gated, see docs/architecture/feedback-widget.md */}
        {process.env.NEXT_PUBLIC_FC_WIDGET_TOKEN && (
          <Script
            src="https://loki.orangecat.ch/widget.js"
            strategy="afterInteractive"
            data-fc-project={process.env.NEXT_PUBLIC_FC_WIDGET_TOKEN}
          />
        )}
      </body>
    </html>
  );
}
