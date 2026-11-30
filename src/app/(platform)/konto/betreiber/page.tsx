/**
 * Where the link from the owner mailbox lands.
 *
 * The link names one account. It works only for that account, signed in, and
 * only for an hour. Then that account is the platform's admin and the owner
 * of every organisation that had no member (src/lib/auth/platform-owner.ts).
 */

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { getSession } from '@/lib/auth/access';
import { grantPlatformOwner, readOwnerLinkToken } from '@/lib/auth/platform-owner';

export const metadata: Metadata = { title: 'Plattform betreiben', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function OwnerLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const session = await getSession().catch(() => null);
  if (!session) {
    redirect(`/anmelden?next=${encodeURIComponent(`/konto/betreiber?token=${token ?? ''}`)}`);
  }

  const named = readOwnerLinkToken(token, new Date(), process.env.BETTER_AUTH_SECRET ?? '');
  const grant = named && named === session.user.id ? await grantPlatformOwner(named) : null;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-16">
      {grant ? (
        <>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Dieses Konto verwaltet jetzt die Plattform
          </h1>
          <p className="text-text-secondary">
            {grant.entered.length > 0
              ? `Sie sind jetzt Inhaberin oder Inhaber von: ${grant.entered.join(', ')}.`
              : 'Es gab keine Organisation ohne Mitglied.'}
          </p>
          <Button href="/start">Zu meinen Organisationen</Button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Dieser Link gilt nicht
          </h1>
          <p className="text-text-secondary">
            Er ist abgelaufen, oder er wurde für ein anderes Konto ausgestellt als das, mit dem Sie
            angemeldet sind. Fordern Sie auf der Kontoseite einen neuen an.
          </p>
          <Button href="/konto">Zum Konto</Button>
        </>
      )}
    </main>
  );
}
