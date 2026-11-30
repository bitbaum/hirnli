/**
 * The journal: markdown in `content/blog`, read by @bitbaum/bip-kit.
 *
 * bip-kit's filesystem contract is the only blog reader; there is no second
 * markdown parser and no article database. A post is published by a reviewed
 * pull request; `draft: true` in its frontmatter keeps it out of every list.
 */

import { join } from 'node:path';
import { readCollection, readEntry } from '@bitbaum/bip-kit/node';

const JOURNAL_PATH = join(process.cwd(), 'content', 'blog');

export function listPublishedPosts() {
  return readCollection(JOURNAL_PATH);
}

export function getPublishedPost(slug: string) {
  return readEntry(JOURNAL_PATH, slug);
}
