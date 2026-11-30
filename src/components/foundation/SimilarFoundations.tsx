import Link from 'next/link';
import Card from '@/components/ui/Card';
import type { SimilarFoundation } from '@/lib/domain/foundation-recommendations';
import { FIT_CONFIG } from '@/lib/config/foundations';
import { getFitLevel } from '@/lib/domain/foundation-helpers';

interface SimilarFoundationsProps {
  /** `/o/<slug>`: the workspace these links stay in. */
  base: string;
  similar: SimilarFoundation[];
}

export default function SimilarFoundations({ similar, base }: SimilarFoundationsProps) {
  if (similar.length === 0) return null;

  return (
    <Card>
      <h3 className="heading-label mb-3">Ähnliche Stiftungen</h3>
      <div className="space-y-3">
        {similar.map(({ foundation: f, reasons }) => {
          const fitLevel = getFitLevel(f);
          return (
            <Link
              key={f.slug}
              href={`${base}/fundraising/stiftungen/${f.slug}`}
              className="block rounded-lg border border-border-default p-3 transition-colors hover:border-primary/30 hover:no-underline"
            >
              <div className="flex items-center justify-between">
                <span className="heading-detail">{f.name}</span>
                <span className={`text-xs font-bold ${FIT_CONFIG[fitLevel].color}`}>
                  {FIT_CONFIG[fitLevel].stars}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {reasons.slice(0, 2).map((reason) => (
                  <span key={reason} className="text-sm text-text-muted">
                    {reason}
                  </span>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
