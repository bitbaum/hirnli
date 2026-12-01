/**
 * Changelog fragments (changes/*.md) and folding them into CHANGELOG.md.
 * Pure functions over strings; the script and the test do the file work.
 */

export const KINDS = ['added', 'changed', 'fixed'] as const;
export type Kind = (typeof KINDS)[number];
const HEADINGS: Record<Kind, string> = { added: 'Added', changed: 'Changed', fixed: 'Fixed' };

export type Fragment = { file: string; date: string; kind: Kind; bullets: string };

const NAME = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** Parse one fragment, or say why it is not one. */
export function parseFragment(file: string, text: string): Fragment | string {
  const name = NAME.exec(file);
  if (!name) return `${file}: name must be YYYY-MM-DD-<slug>.md`;
  const m = /^---\nkind: (\w+)\n---\n\n([\s\S]+)$/.exec(text);
  if (!m) return `${file}: expected front matter with "kind:" and then bullets`;
  const kind = m[1] as Kind;
  if (!KINDS.includes(kind)) return `${file}: kind must be one of ${KINDS.join(', ')}`;
  const bullets = m[2].trim();
  if (!bullets.startsWith('- ')) return `${file}: the body must be a list of "- " bullets`;
  return { file, date: name[1], kind, bullets };
}

/**
 * CHANGELOG.md with the fragments folded in: each under its `## date` and
 * `### Kind`, creating either heading where missing, newest date first,
 * fragments of one date and kind in file-name order.
 */
export function fold(changelog: string, fragments: readonly Fragment[]): string {
  const firstEntry = changelog.search(/^## \d{4}-\d{2}-\d{2}$/m);
  const head = firstEntry === -1 ? changelog.trimEnd() + '\n\n' : changelog.slice(0, firstEntry);
  const body = firstEntry === -1 ? '' : changelog.slice(firstEntry);

  // date -> kind heading -> text (bullets) ; plus the original order of kinds.
  const days = new Map<string, Map<string, string[]>>();
  for (const block of body.split(/^(?=## \d{4}-\d{2}-\d{2}$)/m).filter(Boolean)) {
    const date = /^## (\d{4}-\d{2}-\d{2})$/m.exec(block)![1];
    const kinds = new Map<string, string[]>();
    for (const sec of block.split(/^(?=### )/m).slice(1)) {
      const title = /^### (.+)$/m.exec(sec)![1];
      kinds.set(title, [sec.replace(/^### .+\n/, '').trim()]);
    }
    days.set(date, kinds);
  }
  // Reverse file order, so that after unshift the list reads in file order.
  for (const f of [...fragments].sort((a, b) => b.file.localeCompare(a.file))) {
    const kinds = days.get(f.date) ?? new Map<string, string[]>();
    // Newest first: a folded fragment goes above what the day already has.
    const list = kinds.get(HEADINGS[f.kind]) ?? [];
    list.unshift(f.bullets);
    kinds.set(HEADINGS[f.kind], list);
    days.set(f.date, kinds);
  }
  const order = Object.values(HEADINGS);
  const out = [...days.keys()]
    .sort((a, b) => b.localeCompare(a))
    .map((date) => {
      const kinds = days.get(date)!;
      // Added, Changed, Fixed; any other heading a day already has keeps its place after them.
      const rank = (t: string) => (order.includes(t) ? order.indexOf(t) : order.length);
      const titles = [...kinds.keys()].sort((a, b) => rank(a) - rank(b));
      return (
        `## ${date}\n\n` +
        titles.map((t) => `### ${t}\n\n${kinds.get(t)!.filter(Boolean).join('\n')}\n`).join('\n')
      );
    })
    .join('\n');
  return head + out;
}
