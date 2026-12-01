'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getRaiseOptions, type RaiseOption } from '@/lib/api/raises';
import { RAISE_STATUS_LABELS } from '@/lib/schemas/raise';
import { formatAmount } from '@/lib/domain/raise-doors';
import { useWorkspacePath } from '@/lib/tenant/useWorkspacePath';

/**
 * Which Vorhaben an application asks money for. The list is the
 * organisation's own; an application may name none.
 */
export function RaiseSelect({
  value,
  onChange,
  className,
  labelClassName,
}: {
  value: string;
  onChange: (next: string) => void;
  className: string;
  labelClassName: string;
}) {
  const wp = useWorkspacePath();
  const [options, setOptions] = useState<RaiseOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getRaiseOptions().then((r) => {
      if (cancelled) return;
      if (r.success && r.data) setOptions(r.data);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // A stored id that is no longer among the Vorhaben (one was deleted from
  // the block by hand) still shows, so saving does not silently drop it.
  const known = options?.some((o) => o.id === value) ?? true;

  return (
    <div>
      <label htmlFor="raise-select" className={labelClassName}>
        Vorhaben
      </label>
      {options && options.length === 0 ? (
        <p className="text-sm text-text-secondary">
          Noch kein Vorhaben festgehalten.{' '}
          <Link href={wp('/fundraising/vorhaben')} className="underline">
            Vorhaben festhalten
          </Link>
        </p>
      ) : (
        <select
          id="raise-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={!options}
          className={className}
        >
          <option value="">Keinem Vorhaben zugeordnet</option>
          {!known && value ? <option value={value}>{value} (nicht mehr vorhanden)</option> : null}
          {options?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
              {o.amount ? ` · ${formatAmount(o.amount)}` : ''}
              {o.status !== 'open' ? ` · ${RAISE_STATUS_LABELS[o.status]}` : ''}
            </option>
          ))}
        </select>
      )}
      {failed ? (
        <p className="mt-1 text-sm text-danger-text">Die Vorhaben konnten nicht geladen werden.</p>
      ) : null}
    </div>
  );
}
