import Badge from '@/components/ui/Badge';
import { FIT_DIMENSION_LABELS, type InvestorFit } from '@/lib/domain/investor-fit';

const ANSWER = {
  match: { label: 'passt', variant: 'success' },
  mismatch: { label: 'passt nicht', variant: 'danger' },
  unknown: { label: 'offen', variant: 'outline' },
} as const;

/** The four fit questions, each with its answer and the reason for it. */
export default function FitSummary({ fit }: { fit: InvestorFit }) {
  return (
    <ul className="divide-y divide-border-subtle">
      {fit.dimensions.map((d) => (
        <li key={d.id} className="flex items-start justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="heading-detail">{FIT_DIMENSION_LABELS[d.id]}</p>
            <p className="text-sm text-text-secondary">{d.reason}</p>
          </div>
          <Badge variant={ANSWER[d.answer].variant}>{ANSWER[d.answer].label}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** One line for a list row: "2 von 4 passen, 1 passt nicht". */
export function fitLine(fit: InvestorFit): string {
  const parts = [`${fit.matches} von ${fit.dimensions.length} passen`];
  if (fit.mismatches > 0) parts.push(`${fit.mismatches} passt nicht`);
  if (fit.unknowns > 0) parts.push(`${fit.unknowns} offen`);
  return parts.join(', ');
}
