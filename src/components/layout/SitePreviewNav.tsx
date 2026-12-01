'use client';

/**
 * The public site's pages, as a plain list, for the preview in the workspace.
 *
 * The preview has the workspace's header, not the public one, so the pages a
 * visitor would find in the public menu are listed here instead. The list is
 * built from the same structure the public header draws (`useNavStructure` →
 * `buildNavStructure`, grouped by `navGroupsFor`), with the same hidden routes,
 * so the two cannot offer different pages.
 */

import { useTranslations } from 'next-intl';
import SiteLink from './SiteLink';
import { useNavStructure } from './nav/useNavStructure';
import { navGroupsFor } from '@/lib/config/nav';
import { isShowcasePath } from '@/lib/tenant/site-path-rule';

export function SitePreviewNav({ hiddenHrefs }: { hiddenHrefs: readonly string[] }) {
  const t = useTranslations('common');
  const items = useNavStructure(0, hiddenHrefs);

  const seen = new Set<string>(['/']);
  const links = [{ href: '/', label: 'Startseite' }];
  for (const group of navGroupsFor(items, t('more'))) {
    for (const item of group.items) {
      // The public menu also leads to the product's own page and may hold
      // external links; neither is a page of this organisation's site.
      if (!('path' in item) || typeof item.path !== 'string') continue;
      const href = `/${item.path}`;
      if (!isShowcasePath(href) || seen.has(href)) continue;
      seen.add(href);
      links.push({ href, label: item.label });
    }
  }

  return (
    <nav aria-label="Seiten der öffentlichen Seite" className="mb-8">
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <SiteLink
              href={link.href}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-default bg-surface-base px-3 text-sm font-medium text-text-primary hover:bg-surface-raised"
            >
              {link.label}
            </SiteLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
