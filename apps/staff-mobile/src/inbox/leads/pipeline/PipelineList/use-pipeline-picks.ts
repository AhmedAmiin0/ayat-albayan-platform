import type { LeadStatus } from '@ab/catalog';
import type { PipelineOwner } from '@ab/shared';
import { useState } from 'react';

/** The view's own picks: the owner filter, the stage and the owner sheet (screen state). */
export function usePipelinePicks() {
  const [owner, setOwner] = useState<PipelineOwner | undefined>(undefined);
  const [picked, setPicked] = useState<LeadStatus | null>(null);
  const [owners, setOwners] = useState(false);
  return {
    owner,
    picked,
    owners,
    openOwners: () => setOwners(true),
    closeOwners: () => setOwners(false),
    pickOwner: (next: PipelineOwner) => {
      setOwners(false);
      setOwner(next);
      setPicked(null);
    },
    showAll: () => setOwner('all'),
    pickStage: setPicked,
  };
}
