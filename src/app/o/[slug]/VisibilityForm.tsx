'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { setVisibility, type VisibilityState } from './visibility-actions';

/** For an owner: publish the organisation's pages, or make it private again. */
export function VisibilityForm({
  orgSlug,
  isPublic,
  host,
}: {
  orgSlug: string;
  isPublic: boolean;
  host: string | null;
}) {
  const [state, action, pending] = useActionState<VisibilityState, FormData>(setVisibility, {});
  const nowPublic = state.saved ? state.saved === 'public' : isPublic;

  return (
    <form action={action} className="mt-3 flex flex-col gap-2 border-t border-border-default pt-3">
      <input type="hidden" name="orgSlug" value={orgSlug} />
      <input type="hidden" name="visibility" value={nowPublic ? 'private' : 'public'} />
      {nowPublic ? (
        <p className="text-sm text-text-secondary">
          Auf privat stellen: die öffentliche Seite verschwindet, alle Daten bleiben, Mitglieder
          arbeiten weiter, geteilte Links bleiben gültig.
        </p>
      ) : (
        <label className="flex items-start gap-2 text-sm text-text-secondary">
          <input type="checkbox" name="confirm" className="mt-1 h-4 w-4" />
          <span>
            Die Seiten unter «Vorschau ansehen» werden für alle sichtbar
            {host ? (
              <>
                , unter <span className="font-mono">{host}</span>
              </>
            ) : null}
            . Das lässt sich jederzeit zurücknehmen.
          </span>
        </label>
      )}
      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? 'Wird gespeichert…' : nowPublic ? 'Auf privat stellen' : 'Veröffentlichen'}
        </Button>
      </div>
      {state.error ? (
        <p className="text-sm text-danger-text" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p className="text-sm text-text-primary" role="status">
          {state.saved === 'public' ? 'Veröffentlicht.' : 'Jetzt privat.'}
        </p>
      ) : null}
    </form>
  );
}
