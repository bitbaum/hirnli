'use client';

import { useState } from 'react';
import AddToPipelineButton from './AddToPipelineButton';
import { Button } from '@/components/ui/Button';
import { useWorkspacePath } from '@/lib/tenant/useWorkspacePath';

interface Props {
  foundationId: string;
  foundationName: string;
  gesuchReady: boolean;
  priorityLevel?: number;
}

export default function MobileFoundationActions({
  foundationId,
  foundationName,
  gesuchReady,
  priorityLevel,
}: Props) {
  const wp = useWorkspacePath();
  const [inPipeline, setInPipeline] = useState(false);

  return (
    <div className="mb-4 flex flex-wrap gap-2 lg:hidden">
      <AddToPipelineButton
        foundationId={foundationId}
        foundationName={foundationName}
        priorityLevel={priorityLevel}
        onConflict={() => setInPipeline(true)}
      />
      {gesuchReady && !inPipeline && (
        <>
          <Button href={wp(`/fundraising/stiftungen/${foundationId}/gesuch`)} size="sm">
            Gesuch öffnen
          </Button>
          <Button
            href={wp(`/api/pdf/gesuch/${foundationId}`)}
            variant="secondary"
            size="sm"
            target="_blank"
          >
            PDF
          </Button>
        </>
      )}
    </div>
  );
}
