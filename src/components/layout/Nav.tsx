'use client';

/**
 * The tenant chrome's header, on @bitbaum/sitekit.
 *
 * SiteKit owns the markup and the behaviour: the grouped menu, its no-script
 * fallback, dismissal on Escape, outside click and route change, active states
 * and touch targets. This file supplies only what is Hirnli's: the destinations
 * (from `src/lib/config/nav.ts`, localised through `useNavStructure`), the
 * tenant's mark, and the language and theme controls.
 *
 * It replaced a hand-built header with its own mega menu, dropdowns and mobile
 * accordion (fleet AGENTS.md, "The experience belongs to the package").
 *
 * `logoUrl` is passed in rather than imported: the mark belongs to the tenant,
 * and a client component cannot resolve which tenant a request is for. Absent
 * means no mark, never a default one, which would be another organisation's.
 */

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { SiteMasthead } from '@bitbaum/sitekit/react';
import { BRANDING } from '@/lib/config/branding';
import { useNavStructure } from './nav/useNavStructure';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { navGroupsFor, sitePath } from '@/lib/config/nav';

export default function Nav({
  stiftungenCount,
  hiddenHrefs,
  logoUrl,
  logoAlt,
}: {
  stiftungenCount: number;
  /** Routes this tenant has not authored — omitted from the menu. */
  hiddenHrefs?: readonly string[];
  logoUrl?: string;
  logoAlt: string;
}) {
  const pathname = usePathname() || '/';
  const t = useTranslations('common');
  const items = useNavStructure(stiftungenCount, hiddenHrefs);

  return (
    <SiteMasthead
      appearance="application"
      chrome={{
        name: BRANDING.siteName,
        tagline: BRANDING.siteTagline,
        footerNote: BRANDING.siteTagline,
      }}
      navItems={items
        .filter((i) => i.href)
        .map((i) => ({ path: sitePath(i.href!), label: i.text }))}
      navGroups={navGroupsFor(items, t('more'))}
      currentPath={sitePath(pathname)}
      Link={Link}
      navLabel={t('mainNav')}
      menuLabel={t('menu')}
      brand={
        <span className="flex items-center gap-3">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={logoAlt}
              width={BRANDING.logoBox.width}
              height={BRANDING.logoBox.height}
              priority
              // Unoptimised on purpose: `logoUrl` is any URL a customer gives,
              // and `/_next/image` refuses hosts not in next.config. The box is
              // enforced here so a mark of any size fits the header.
              unoptimized
              style={{ height: BRANDING.logoBox.height, width: 'auto' }}
              className="max-w-none object-contain"
            />
          ) : null}
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-semibold text-revamp-green">{BRANDING.siteName}</span>
            <span className="text-sm text-text-muted">{BRANDING.siteTagline}</span>
          </span>
        </span>
      }
      actions={
        <>
          <LanguageToggle />
          <ThemeToggle />
        </>
      }
    />
  );
}
