import { daysSince, STALE_AFTER_DAYS } from '@/lib/domain/investor-fit';
import { formatDateCH } from '@/lib/utils/format';

/** Where a fact was read and when. Rendered under every sourced value. */
export function SourceNote({
  sourceUrl,
  readAt,
  today,
}: {
  sourceUrl: string;
  readAt: string;
  today: string;
}) {
  const stale = daysSince(readAt, today) > STALE_AFTER_DAYS;
  return (
    <p className="mt-1 text-xs text-text-muted">
      <a
        href={sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 break-all"
      >
        {new URL(sourceUrl).hostname.replace(/^www\./, '')}
      </a>
      , gelesen am {formatDateCH(readAt)}
      {stale && ` – älter als ${STALE_AFTER_DAYS} Tage, vor Gebrauch neu prüfen`}
    </p>
  );
}

/**
 * One register field: its label, then either the sourced value with its
 * source, or the reason there is none. Never an empty cell.
 */
export function SourcedFact({
  label,
  fact,
  missing,
  today,
  children,
}: {
  label: string;
  fact?: { sourceUrl: string; readAt: string; quote?: string };
  missing?: string;
  today: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-border-subtle py-4 last:border-b-0">
      <dt className="heading-xs-label">{label}</dt>
      <dd className="mt-1">
        {fact ? (
          <>
            <div className="text-text-primary">{children}</div>
            {fact.quote && <p className="mt-1 text-sm text-text-secondary">«{fact.quote}»</p>}
            <SourceNote sourceUrl={fact.sourceUrl} readAt={fact.readAt} today={today} />
          </>
        ) : (
          <p className="text-sm text-text-muted">Nicht belegt. {missing}</p>
        )}
      </dd>
    </div>
  );
}
