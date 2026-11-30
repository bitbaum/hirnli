import type { Metadata } from 'next';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import { listPublishedPosts } from '@/lib/content/blog';

export const metadata: Metadata = {
  title: 'Journal',
  description: `What is being built on ${PLATFORM_BRAND.name}, what was found on the way, and what is not live yet.`,
};

export const dynamic = 'force-dynamic';

export default function JournalPage() {
  const posts = listPublishedPosts();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Journal"
        subtitle={`${PLATFORM_BRAND.name} wird öffentlich gebaut. Hier steht, was entsteht, was dabei herauskam und was noch nicht live ist.`}
      />
      {posts.length === 0 ? (
        <EmptyState
          title="Noch kein Beitrag veröffentlicht"
          description="Der Stand der Arbeit steht in der Roadmap."
          action={{ label: 'Zur Roadmap', href: '/roadmap' }}
        />
      ) : (
        <ol className="overflow-hidden rounded-xl border border-border-default">
          {posts.map((post) => (
            <li key={post.slug} className="border-b border-border-default last:border-b-0">
              <Link
                href={`/blog/${post.slug}`}
                className="block px-4 py-4 transition-standard hover:bg-surface-raised hover:no-underline"
              >
                <p className="text-xs text-text-muted">
                  {post.date} · {post.readingMinutes} Min.
                </p>
                <h2 className="heading-item">{post.title}</h2>
                <p className="text-sm text-text-secondary">{post.summary}</p>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
