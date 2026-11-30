'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { requestOwnerLink, type OwnerLinkState } from './owner-actions';

/** One button: mail the owner mailbox a link that makes this account the admin. */
export function OwnerLinkCard({ mailbox }: { mailbox: string }) {
  const [state, action, pending] = useActionState<OwnerLinkState>(requestOwnerLink, {});
  return (
    <section className="rounded-lg border border-border-default p-4">
      <h2 className="text-base font-semibold text-text-primary">Sie betreiben diese Plattform?</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Wir senden einen Link an {mailbox}. Öffnen Sie ihn in diesem Browser, dann verwaltet dieses
        Konto die Plattform. Der Link gilt eine Stunde.
      </p>
      {state.sent ? (
        <p className="mt-3 text-sm text-text-primary" role="status">
          Gesendet. Bitte öffnen Sie die E-Mail in {mailbox}.
        </p>
      ) : (
        <form action={action} className="mt-3">
          <Button type="submit" disabled={pending}>
            {pending ? 'Wird gesendet…' : 'Link senden'}
          </Button>
        </form>
      )}
      {state.error ? (
        <p className="mt-3 text-sm text-danger-text" role="alert">
          {state.error}
        </p>
      ) : null}
    </section>
  );
}
