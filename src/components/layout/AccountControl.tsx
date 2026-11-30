'use client';

/**
 * The account control in every chrome that has one: AccountKit's menu when
 * someone is signed in, a sign-in link when nobody is.
 *
 * The person is resolved on the server by the layout and passed in, so the
 * control is right on the first paint. Signing out is the server action, which
 * ends the session where it was issued and lands on the sign-in page.
 */

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AccountControl as KitAccountControl, type AccountUser } from '@bitbaum/accountkit';
import { signOutOfHirnli } from '@/lib/auth/actions';

export function AccountControl({ user }: { user: AccountUser | null }) {
  const t = useTranslations('common');
  return (
    <KitAccountControl
      state={user}
      signIn={{ href: '/anmelden', label: t('signIn') }}
      onSignOut={() => signOutOfHirnli()}
      groups={[{ id: 'account', items: [{ id: 'konto', label: t('account'), href: '/konto' }] }]}
      renderLink={(props) => <Link {...props} />}
      labels={{
        trigger: t.raw('accountMenuTrigger') as string,
        menu: t('account'),
        signOut: t('signOut'),
        signingOut: t('signingOut'),
        signOutFailed: t('signOutFailed'),
        signIn: t('signIn'),
      }}
    />
  );
}
