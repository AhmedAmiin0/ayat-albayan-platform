import { leadStatusSchema } from '@ab/catalog';
import type { PipelineOwner } from '@ab/shared';
import { useState } from 'react';
import type { PipelineParams } from '@/inbox/leads/pipeline/pipeline-params.schemas';

/**
 * The view's picks, kept in the route's params (owner, stage, and on custom pipelines the
 * pipeline); a new owner or pipeline opens on its own first stage. The sheet is screen state.
 */
export function usePipelinePicks(input: {
  params: PipelineParams;
  onParams: (patch: PipelineParams) => void;
}) {
  const { params, onParams } = input;
  const [owners, setOwners] = useState(false);
  return {
    owner: params.owner,
    picked: leadStatusSchema.safeParse(params.stage).data ?? null,
    stage: params.stage ?? null,
    pipeline: params.pipeline,
    owners,
    openOwners: () => setOwners(true),
    closeOwners: () => setOwners(false),
    pickOwner: (next: PipelineOwner) => {
      setOwners(false);
      onParams({ owner: next, stage: undefined });
    },
    pickPipeline: (next: string) => {
      setOwners(false);
      onParams({ pipeline: next, stage: undefined });
    },
    showAll: () => onParams({ owner: 'all' }),
    pickStage: (next: string) => onParams({ stage: next }),
  };
}
