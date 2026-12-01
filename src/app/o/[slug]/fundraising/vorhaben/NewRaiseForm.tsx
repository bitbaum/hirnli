'use client';

import { useActionState } from 'react';
import { DictationField } from '@bitbaum/chatkit/react';
import { Button } from '@/components/ui/Button';
import { INSTRUMENTS, INSTRUMENT_LABELS } from '@/lib/schemas/raise';
import { createRaise, type RaiseState } from './actions';

const FIELD =
  'mt-1 w-full min-h-11 rounded-lg border border-border-default bg-surface-base px-3 text-sm text-text-primary';

export function NewRaiseForm({ orgSlug }: { orgSlug: string }) {
  const [state, action, pending] = useActionState<RaiseState, FormData>(createRaise, {});
  // A form is reset after its action runs. On a refusal the action hands back
  // what was typed, so nothing is lost; after a save the fields start empty.
  // The key remounts the fields so they take those values as their defaults.
  const v = state.values;
  const round = state.error ? `refused:${JSON.stringify(v)}` : state.saved ? 'saved' : 'new';

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="orgSlug" value={orgSlug} />

      <div key={round} className="flex flex-col gap-4">
        <label className="text-sm font-medium text-text-primary">
          Titel
          <input
            name="title"
            required
            minLength={3}
            maxLength={120}
            defaultValue={v?.title ?? ''}
            className={FIELD}
          />
        </label>

        <label className="text-sm font-medium text-text-primary">
          Wofür ist das Geld?
          <DictationField
            name="purpose"
            defaultValue={v?.purpose ?? ''}
            required
            multiline
            rows={4}
            maxLength={2000}
            placeholder="Was damit getan wird, in ein bis zwei Sätzen."
          />
        </label>

        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="flex-1 text-sm font-medium text-text-primary">
            Betrag in CHF
            <input
              name="amount"
              inputMode="numeric"
              defaultValue={v?.amount ?? ''}
              className={FIELD}
              placeholder="leer, wenn offen"
            />
          </label>
          <label className="flex-1 text-sm font-medium text-text-primary">
            Falls offen: warum?
            <input
              name="amountOpenBecause"
              maxLength={300}
              defaultValue={v?.amountOpenBecause ?? ''}
              className={FIELD}
              placeholder="z. B. Offerten stehen noch aus"
            />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-text-primary">
            Welche Art von Geld können Sie dafür annehmen?
          </legend>
          <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1">
            {INSTRUMENTS.map((i) => (
              <label
                key={i}
                className="flex min-h-11 items-center gap-2 text-sm text-text-secondary"
              >
                <input
                  type="checkbox"
                  name={`instrument:${i}`}
                  defaultChecked={v?.instruments.includes(i) ?? false}
                  className="h-4 w-4"
                />
                {INSTRUMENT_LABELS[i]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {state.error ? (
        <p className="text-sm text-danger-text" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p className="text-sm text-text-primary" role="status">
          Gespeichert, als Entwurf.
        </p>
      ) : null}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Wird gespeichert…' : 'Vorhaben festhalten'}
        </Button>
      </div>
    </form>
  );
}
