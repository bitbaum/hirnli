'use client';

import SiteLink from '@/components/layout/SiteLink';
import Card, { CardHeader, CardTitle } from '@/components/ui/Card';
import { buildNextSteps } from '../data';
import { useWorkspacePath } from '@/lib/tenant/useWorkspacePath';

export default function NextSteps() {
  const wp = useWorkspacePath();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nächste Schritte</CardTitle>
      </CardHeader>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {buildNextSteps(wp('')).map((step) => (
          <div key={step.step} className="rounded-lg border border-border-default p-4">
            <h3 className="mb-2 heading-item">{step.step}</h3>
            <p className="mb-3 text-sm text-text-muted">{step.description}</p>
            <SiteLink href={step.href} className="text-sm font-medium text-primary hover:underline">
              {step.linkLabel} &rarr;
            </SiteLink>
          </div>
        ))}
      </div>
    </Card>
  );
}
