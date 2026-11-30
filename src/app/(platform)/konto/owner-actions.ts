'use server';

/**
 * "I run this platform": mail a one-hour link to the owner mailbox.
 *
 * The account that asks is named in the link. Opening it proves the mailbox,
 * and only the account that asked can use it (src/lib/auth/platform-owner.ts).
 */

import { conventionalFrom, fromAddress, sendMail } from '@bitbaum/mail-kit';
import { getSession } from '@/lib/auth/access';
import { mailConfigured } from '@/lib/auth/server';
import { ownerLinkToken, ownerMailboxes } from '@/lib/auth/platform-owner';
import { PLATFORM_HOST } from '@/lib/tenant/registry';

export type OwnerLinkState = { sent?: boolean; error?: string };

export async function requestOwnerLink(): Promise<OwnerLinkState> {
  const session = await getSession();
  if (!session) return { error: 'Nicht angemeldet.' };

  const to = ownerMailboxes();
  const secret = process.env.BETTER_AUTH_SECRET ?? '';
  if (to.length === 0 || !secret || !mailConfigured()) {
    return { error: 'Auf diesem Server ist kein Betreiber-Postfach eingerichtet.' };
  }

  const base = process.env.BETTER_AUTH_URL ?? `https://${PLATFORM_HOST}`;
  const link = `${base}/konto/betreiber?token=${encodeURIComponent(
    ownerLinkToken(session.user.id, new Date(), secret),
  )}`;

  const result = await sendMail({
    from: fromAddress() ?? conventionalFrom('hirnli'),
    to,
    subject: 'Hirnli: Bestätigen Sie, dass Sie die Plattform betreiben',
    text:
      'Ein angemeldetes Konto bei Hirnli hat angegeben, die Plattform zu betreiben.\n\n' +
      'Wenn Sie das waren: Öffnen Sie diesen Link im selben Browser, in dem Sie angemeldet sind. ' +
      'Er gilt eine Stunde.\n\n' +
      `${link}\n\n` +
      'Wenn Sie das nicht waren, tun Sie nichts. Ohne diesen Link ändert sich nichts.',
  });
  if (!result.sent) return { error: 'Die E-Mail konnte nicht gesendet werden.' };
  return { sent: true };
}
