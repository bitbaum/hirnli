/**
 * The public programme register, read live like the investors.
 */

import { cache } from 'react';
import { asc, eq } from 'drizzle-orm';
import { db } from './client';
import { programmes } from './schema';
import { programmeSchema, type Programme } from '@/lib/schemas/programme';

function parseRow(row: { id: string; data: unknown }): Programme | null {
  const parsed = programmeSchema.safeParse(row.data);
  if (!parsed.success || parsed.data.id !== row.id) {
    console.warn(
      `[programmes] row '${row.id}' left out: ${
        parsed.success ? 'data.id differs from the row id' : parsed.error.issues[0]?.message
      }`,
    );
    return null;
  }
  return parsed.data;
}

export const getAllProgrammes = cache(async (): Promise<Programme[]> => {
  const rows = await db
    .select({ id: programmes.id, data: programmes.data })
    .from(programmes)
    .where(eq(programmes.archived, false))
    .orderBy(asc(programmes.name));
  return rows.map(parseRow).filter((p): p is Programme => p !== null);
});
