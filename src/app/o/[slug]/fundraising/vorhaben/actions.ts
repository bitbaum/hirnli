'use server';

/**
 * Writing down a raise, and opening or closing it.
 *
 * Server actions, like the other workspace forms: the caller must be a member
 * of the organisation named in the form, checked here and not assumed from
 * the page that rendered it.
 */

import { revalidatePath } from 'next/cache';
import { getOrgAccess } from '@/lib/auth/access';
import {
  createOrgContent,
  getVersionedOrgContent,
  writeOrgContent,
} from '@/lib/content/org-content';
import { raiseIdFor } from '@/lib/domain/raise-doors';
import {
  INSTRUMENTS,
  raiseSchema,
  raisesBlockSchema,
  raiseStatusSchema,
  type Raise,
  type RaisesBlock,
} from '@/lib/schemas/raise';

/** What was typed, handed back on a refusal so the form does not lose it. */
export type RaiseValues = {
  title: string;
  purpose: string;
  amount: string;
  amountOpenBecause: string;
  instruments: string[];
};

export type RaiseState = { error?: string; saved?: boolean; values?: RaiseValues };

const CONFLICT =
  'Jemand anderes hat inzwischen gespeichert. Bitte die Seite neu laden; Ihre Eingabe wurde nicht gespeichert.';

/** Store the block, creating it on the first raise. Null on a write conflict. */
async function store(
  orgId: string,
  change: (block: RaisesBlock) => RaisesBlock | string,
): Promise<string | null> {
  const current = await getVersionedOrgContent('raises', raisesBlockSchema, { orgId });
  const next = change(current?.value ?? { raises: [] });
  if (typeof next === 'string') return next;
  const parsed = raisesBlockSchema.safeParse(next);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? 'Ungültige Eingabe.';

  if (!current) {
    return (await createOrgContent('raises', parsed.data, { orgId })) ? null : CONFLICT;
  }
  const result = await writeOrgContent('raises', parsed.data, current.version, { orgId });
  return result.ok ? null : CONFLICT;
}

export async function createRaise(_prev: RaiseState, formData: FormData): Promise<RaiseState> {
  const access = await getOrgAccess(String(formData.get('orgSlug') ?? ''));
  if (!access) return { error: 'Kein Zugriff auf diese Organisation.' };

  const rawAmount = String(formData.get('amount') ?? '').replace(/[’'\s]/g, '');
  const amountValue = rawAmount === '' ? null : Number(rawAmount);
  const reason = String(formData.get('amountOpenBecause') ?? '').trim();
  const instruments = INSTRUMENTS.filter((i) => formData.get(`instrument:${i}`) === 'on');
  const title = String(formData.get('title') ?? '');
  const purpose = String(formData.get('purpose') ?? '');
  const values: RaiseValues = {
    title,
    purpose,
    amount: String(formData.get('amount') ?? ''),
    amountOpenBecause: reason,
    instruments,
  };
  const refuse = (error: string): RaiseState => ({ error, values });

  if (amountValue !== null && (!Number.isInteger(amountValue) || amountValue <= 0)) {
    return refuse('Bitte den Betrag als ganze Zahl eintragen, oder leer lassen.');
  }
  if (amountValue !== null && reason) {
    return refuse('Bitte entweder einen Betrag eintragen oder sagen, warum er offen ist.');
  }
  if (amountValue === null && reason.length < 3) {
    return refuse('Bitte einen Betrag eintragen, oder kurz sagen, warum er noch offen ist.');
  }
  if (instruments.length === 0) {
    return refuse('Bitte mindestens eine Art von Geld wählen.');
  }
  const error = await store(access.orgSlug, (block) => {
    const candidate = {
      id: raiseIdFor(
        title,
        block.raises.map((r) => r.id),
      ),
      title,
      purpose,
      ...(amountValue !== null
        ? { amount: { currency: 'CHF' as const, value: amountValue } }
        : { amountOpenBecause: reason }),
      instruments,
      status: 'draft' as const,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const parsed = raiseSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path[0];
      if (field === 'title') return 'Bitte einen Titel mit mindestens drei Zeichen eintragen.';
      if (field === 'purpose') return 'Bitte in ein bis zwei Sätzen sagen, wofür das Geld ist.';
      return 'Diese Eingabe lässt sich so nicht speichern.';
    }
    const raise: Raise = parsed.data;
    return { raises: [...block.raises, raise] };
  });
  if (error) return refuse(error);

  revalidatePath(`/o/${access.orgSlug}/fundraising/vorhaben`);
  revalidatePath(`/o/${access.orgSlug}`);
  return { saved: true };
}

export async function setRaiseStatus(formData: FormData): Promise<void> {
  const access = await getOrgAccess(String(formData.get('orgSlug') ?? ''));
  if (!access) return;
  const id = String(formData.get('id') ?? '');
  const status = raiseStatusSchema.safeParse(formData.get('status'));
  if (!status.success) return;

  await store(access.orgSlug, (block) =>
    block.raises.some((r) => r.id === id)
      ? { raises: block.raises.map((r) => (r.id === id ? { ...r, status: status.data } : r)) }
      : 'Dieses Vorhaben gibt es nicht.',
  );
  revalidatePath(`/o/${access.orgSlug}/fundraising/vorhaben`);
  revalidatePath(`/o/${access.orgSlug}`);
}
