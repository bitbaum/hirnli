import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleBody, ReadingProgress } from '@bitbaum/bip-kit/react';
import { PLATFORM_BRAND } from '@/lib/config/platform-brand';
import { getPublishedPost } from '@/lib/content/blog';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return { title: 'Beitrag nicht gefunden', robots: { index: false, follow: false } };
  return {
    title: post.title,
    description: post.summary,
    openGraph: { title: post.title, description: post.summary, type: 'article' },
  };
}

export default async function JournalPost({ params }: Props) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) notFound();

  return (
    <>
      <ReadingProgress />
      <article className="mx-auto max-w-3xl">
        <Link href="/blog" className="text-sm text-text-muted underline">
          Alle Beiträge
        </Link>
        <header className="mb-8 mt-4 border-b border-border-subtle pb-6">
          <p className="text-xs text-text-muted">
            {post.date} · {post.readingMinutes} Min. · {post.author || PLATFORM_BRAND.name}
          </p>
          <h1 className="heading-page mt-1">{post.title}</h1>
          <p className="mt-2 text-text-secondary">{post.summary}</p>
        </header>
        <ArticleBody blocks={post.blocks} />
      </article>
    </>
  );
}
