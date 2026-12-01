/**
 * The one place that reads a tenant's CONTENT.
 *
 * `resolve.ts` made identity per-tenant: name, address, logo all come from
 * `org_profiles`. Content did not follow. It still lives in TypeScript
 * constants written for the first customer, which is why 85% of every rendered
 * page is byte-identical between the two tenants — the same organisation's
 * impact figures, finances, team and prose, with the name substituted. The
 * substitution is what makes it wrong rather than merely unfinished: it
 * presents one organisation's facts as the reader's own.
 *
 * `org_content` has existed since 0007 and is seeded for the reference tenant.
 * What was missing was this: anything that reads it. The seed wrote into a
 * mirror nobody looked at.
 *
 * ── THE RULE ────────────────────────────────────────────────────────────────
 * A tenant with no content for a block gets NOTHING — never another tenant's.
 * `get()` returns null and the caller renders an empty state or omits the
 * section. There is deliberately no fallback, because a fallback IS the
 * contamination: it is exactly the behaviour that put one customer's founding
 * year, laptop counts and staff on another customer's pages.
 *
 * This mirrors decisions already made one layer down — `parseBranding` falls
 * back to no logo rather than another's mark, and `getTenantById` throws rather
 * than substitute a tenant.
 *
 * ── TWO KINDS OF BLOCK ──────────────────────────────────────────────────────
 * Stored rows are one of two things, and the distinction decides whether a
 * block can ever be shared:
 *
 *   DATA  — this organisation's measured facts. Frozen values, no placeholders.
 *           `numbers` is 52 such entries. Cannot be shared or templated: filling
 *           `{{founded}}` into "1'200 laptops since 2003" prints the reader's
 *           year over the first tenant's count.
 *   PROSE — narrative with `{{name}}`-style slots, filled per request by
 *           `fillContent()`. Shareable in shape, but still authored by and
 *           about one organisation, so it is still stored per tenant.
 *
 * Both are keyed by `org_id`, so the storage model already enforces the split.
 */

import { cache } from 'react';
import { and, eq } from 'drizzle-orm';
import type { ZodType } from 'zod';
import { db } from '@/lib/db/client';
import { orgContent } from '@/lib/db/schema';
import { getCurrentOrgId } from '@/lib/tenant/resolve';

/** Content blocks a tenant may have authored. The vocabulary, in one place. */
export const CONTENT_KEYS = [
  'stories',
  'budget',
  'numbers',
  'schwerpunkte',
  'themes',
  'gesuch-templates',
  // What the organisation is raising from investors. See docs/FUNDERS.md.
  'raise-profile',
  // What a triage model is told about the organisation. See src/lib/schemas/triage-brief.ts.
  'triage-brief',
  // What the organisation wants money for. See src/lib/schemas/raise.ts.
  'raises',
] as const;

export type ContentKey = (typeof CONTENT_KEYS)[number];

/** Default locale for a stored block. The PK is (org_id, key, locale). */
const DEFAULT_LOCALE = 'de';

/**
 * Raw JSON for one block, or null when this tenant has not authored it.
 *
 * Request-cached: a page renders several sections from the same block and must
 * not issue a query each time.
 */
const readRaw = cache(
  async (orgId: string, key: string, locale: string): Promise<unknown | null> => {
    const rows = await db
      .select({ value: orgContent.value })
      .from(orgContent)
      .where(
        and(eq(orgContent.orgId, orgId), eq(orgContent.key, key), eq(orgContent.locale, locale)),
      )
      .limit(1);

    return rows[0]?.value ?? null;
  },
);

/**
 * One tenant's content block, validated, or null if it has none.
 *
 * The schema is required rather than optional: a jsonb column is `unknown`, and
 * handing `unknown` to a renderer as if it were typed is how a bad row becomes
 * a runtime crash on a public page. Validating at the boundary is the same rule
 * `parseTenant` follows for the profile.
 *
 * A row that EXISTS but does not validate throws, rather than being treated as
 * absent. Absent means "this tenant has not written this yet" and is a normal,
 * renderable state; malformed means someone wrote something wrong, and quietly
 * showing an empty page would hide it.
 */
export async function getOrgContent<T>(
  key: ContentKey,
  schema: ZodType<T>,
  opts: { orgId?: string; locale?: string } = {},
): Promise<T | null> {
  const orgId = opts.orgId ?? (await getCurrentOrgId());
  const locale = opts.locale ?? DEFAULT_LOCALE;

  const raw = await readRaw(orgId, key, locale);
  if (raw === null) return null;

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `org_content["${orgId}"]["${key}"]["${locale}"] does not match its schema: ` +
        parsed.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
          .join('; '),
    );
  }
  return parsed.data;
}

/**
 * Has this tenant authored this block?
 *
 * For deciding whether a section or a nav entry exists at all, without paying
 * to validate a block you are not about to render.
 */
export async function hasOrgContent(
  key: ContentKey,
  opts: { orgId?: string; locale?: string } = {},
): Promise<boolean> {
  const orgId = opts.orgId ?? (await getCurrentOrgId());
  return (await readRaw(orgId, key, opts.locale ?? DEFAULT_LOCALE)) !== null;
}

/** Which blocks this tenant has. Used to build navigation from its own content. */
export async function authoredContentKeys(orgId?: string): Promise<Set<ContentKey>> {
  const id = orgId ?? (await getCurrentOrgId());
  const rows = await db
    .select({ key: orgContent.key })
    .from(orgContent)
    .where(eq(orgContent.orgId, id));

  const authored = new Set(rows.map((r) => r.key));
  return new Set(CONTENT_KEYS.filter((k) => authored.has(k)));
}

/** A block plus the version it was read at, for a safe write-back. */
export interface VersionedContent<T> {
  value: T;
  version: number;
}

/**
 * Read a block together with its version, for editing.
 *
 * The version is what makes a write safe against a second editor. Without it
 * two people opening the same story and saving ten minutes apart produce a
 * last-writer-wins result in which the first person's paragraphs are gone and
 * nothing said so.
 */
export async function getVersionedOrgContent<T>(
  key: ContentKey,
  schema: ZodType<T>,
  opts: { orgId?: string; locale?: string } = {},
): Promise<VersionedContent<T> | null> {
  const orgId = opts.orgId ?? (await getCurrentOrgId());
  const locale = opts.locale ?? DEFAULT_LOCALE;

  const rows = await db
    .select({ value: orgContent.value, version: orgContent.version })
    .from(orgContent)
    .where(and(eq(orgContent.orgId, orgId), eq(orgContent.key, key), eq(orgContent.locale, locale)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = schema.safeParse(row.value);
  if (!parsed.success) {
    throw new Error(
      `org_content["${orgId}"]["${key}"]["${locale}"] does not match its schema: ` +
        parsed.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
          .join('; '),
    );
  }
  return { value: parsed.data, version: row.version };
}

export type WriteResult = { ok: true; version: number } | { ok: false; reason: 'conflict' };

/**
 * Replace a block, but only if nobody else has written it meanwhile.
 *
 * `expectedVersion` is the version the editor loaded. A mismatch means someone
 * saved in between, and the write is refused rather than applied: the caller
 * can then reload and show what changed. Silently winning would delete a
 * colleague's writing, which is the kind of loss people do not discover until
 * the document goes out.
 *
 * The value is validated by the caller's schema BEFORE it reaches here — this
 * function does not know what shape any given key holds, and a writer that
 * accepts anything is how a malformed row gets into a column every reader
 * trusts.
 */
export async function writeOrgContent(
  key: ContentKey,
  value: unknown,
  expectedVersion: number,
  opts: { orgId?: string; locale?: string } = {},
): Promise<WriteResult> {
  const orgId = opts.orgId ?? (await getCurrentOrgId());
  const locale = opts.locale ?? DEFAULT_LOCALE;

  const updated = await db
    .update(orgContent)
    .set({ value, version: expectedVersion + 1, updatedAt: new Date() })
    .where(
      and(
        eq(orgContent.orgId, orgId),
        eq(orgContent.key, key),
        eq(orgContent.locale, locale),
        eq(orgContent.version, expectedVersion),
      ),
    )
    .returning({ version: orgContent.version });

  return updated[0] ? { ok: true, version: updated[0].version } : { ok: false, reason: 'conflict' };
}

/**
 * Create a block a tenant does not have, without touching one it does.
 *
 * `ON CONFLICT DO NOTHING` rather than an upsert: the caller is starting
 * something, and if a row already exists then somebody has written content that
 * a starter shape would silently erase. Returns false in that case so the
 * caller can say so instead of reporting success.
 */
export async function createOrgContent(
  key: ContentKey,
  value: unknown,
  opts: { orgId?: string; locale?: string } = {},
): Promise<boolean> {
  const orgId = opts.orgId ?? (await getCurrentOrgId());
  const locale = opts.locale ?? DEFAULT_LOCALE;

  const inserted = await db
    .insert(orgContent)
    .values({ orgId, key, locale, value, version: 1 })
    .onConflictDoNothing()
    .returning({ key: orgContent.key });

  return inserted.length > 0;
}
