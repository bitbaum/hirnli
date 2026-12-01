'use client';

/**
 * `next/link` for a link to one of the organisation's public pages.
 *
 * Write the href as the page is addressed on the organisation's own host
 * (`/wirkung`); it is rendered for where the page is shown, which inside the
 * workspace is the preview (`/o/<slug>/seite/wirkung`). Server components use
 * this instead of the hook. See src/lib/tenant/site-path-rule.ts.
 */

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useSitePath } from '@/lib/tenant/site-path';

type SiteLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & { href: string };

export default function SiteLink({ href, ...rest }: SiteLinkProps) {
  const sitePath = useSitePath();
  return <Link href={sitePath(href)} {...rest} />;
}
