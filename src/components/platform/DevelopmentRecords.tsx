/**
 * Roadmap and changelog, rendered by @bitbaum/bip-kit from the product's public
 * profile on Loki's fleet map. The records are authored in this repository's
 * ROADMAP.md and CHANGELOG.md and ingested there; this page only renders them.
 * When the map cannot be read, bip-kit says so instead of showing a stale copy.
 */

import { loadDevelopmentProfile } from '@bitbaum/bip-kit';
import { DevelopmentPage } from '@bitbaum/bip-kit/react';
import { PLATFORM_BRAND, developmentProfileUrl } from '@/lib/config/platform-brand';

export async function DevelopmentRecords({ section }: { section: 'roadmap' | 'changelog' }) {
  const profile = await loadDevelopmentProfile(
    PLATFORM_BRAND.developmentMapUrl,
    PLATFORM_BRAND.developmentSlug,
  );
  return (
    <DevelopmentPage
      profile={profile}
      section={section}
      homeHref={PLATFORM_BRAND.marketingPath}
      profileHref={developmentProfileUrl}
    />
  );
}
