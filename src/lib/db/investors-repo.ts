/**
 * Reading the investor register.
 *
 * Every row is parsed through `investorSchema`. A row that does not parse is
 * left out and logged: the schema is what guarantees each fact has a source,
 * so a row that fails it is a row whose facts cannot be shown as sourced.
 *
 * Request-cached only. The register is small and hand-curated, and an import
 * should be visible on the next page load.
 */

import { cache } from 'react';
import { and, asc, eq } from 'drizzle-orm';
import { db } from './client';
import { investors } from './schema';
import { investorSchema, raiseProfileSchema, type Investor } from '@/lib/schemas/investor';
import { getOrgContent } from '@/lib/content/org-content';

function parseRow(row: { id: string; data: unknown }): Investor | null {
  const parsed = investorSchema.safeParse(row.data);
  if (!parsed.success || parsed.data.id !== row.id) {
    console.warn(
      `[investors] row '${row.id}' left out: ${
        parsed.success ? 'data.id differs from the row id' : parsed.error.issues[0]?.message
      }`,
    );
    return null;
  }
  return parsed.data;
}

export const getAllInvestors = cache(async (): Promise<Investor[]> => {
  const rows = await db
    .select({ id: investors.id, data: investors.data })
    .from(investors)
    .where(eq(investors.archived, false))
    .orderBy(asc(investors.name));
  return rows.map(parseRow).filter((i): i is Investor => i !== null);
});

export const getInvestorBySlug = cache(async (slug: string): Promise<Investor | null> => {
  const rows = await db
    .select({ id: investors.id, data: investors.data })
    .from(investors)
    .where(and(eq(investors.id, slug), eq(investors.archived, false)))
    .limit(1);
  return rows[0] ? parseRow(rows[0]) : null;
});

/** What the viewing organisation is raising, or null if it has not said. */
export function getRaiseProfile() {
  return getOrgContent('raise-profile', raiseProfileSchema);
}
