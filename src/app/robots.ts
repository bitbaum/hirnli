import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        disallow: [
          '/gesuch/share/', // Share pages: sent directly, not discovered via search
          '/fundraising/', // Old tool links: they redirect to the workspace
          '/o/', // The workspace: members only (tools and data routes)
          '/api/', // API routes
        ],
      },
    ],
  };
}
