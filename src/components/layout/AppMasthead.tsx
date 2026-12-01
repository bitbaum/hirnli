'use client';

/**
 * The header of the platform and organisation chromes, on @bitbaum/sitekit.
 *
 * A thin client wrapper because SiteKit marks the current page from the path,
 * and only the client knows it without threading it through every layout. The
 * tenant chrome's header (`Nav.tsx`) is the same component with its grouped
 * menu. What each chrome supplies is its own: brand, destinations, actions.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { SiteMasthead } from '@bitbaum/sitekit/react';

export type AppNavItem = { path: string; label: string };
export type AppNavGroup = { label: string; items: AppNavItem[] };

export function AppMasthead({
  name,
  tagline,
  navItems,
  navGroups,
  actions,
}: {
  name: string;
  tagline: string;
  /** In-site paths without the leading slash, e.g. 'o/beispiel/inhalte'. */
  navItems: AppNavItem[];
  /** Grouped menus for a wide screen. Without them the items sit in one row. */
  navGroups?: AppNavGroup[];
  actions?: React.ReactNode;
}) {
  const pathname = usePathname() || '/';
  const t = useTranslations('common');
  return (
    <SiteMasthead
      appearance="application"
      chrome={{ name, tagline, footerNote: tagline }}
      navItems={navItems}
      navGroups={navGroups}
      currentPath={pathname.replace(/^\//, '')}
      Link={Link}
      navLabel={t('mainNav')}
      menuLabel={t('menu')}
      brand={
        <span className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-tight text-text-primary">{name}</span>
          <span className="hidden text-sm text-text-muted sm:inline">{tagline}</span>
        </span>
      }
      actions={actions}
    />
  );
}
