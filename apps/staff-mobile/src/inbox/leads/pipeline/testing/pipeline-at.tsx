import { useState, type ReactNode } from 'react';
import { PipelineView } from '@/inbox/leads/pipeline';
import type { PipelineParams } from '@/inbox/leads/pipeline';

interface PipelineAtProps {
  switcher: ReactNode;
  /** The route's params the view opens with. */
  start?: PipelineParams;
}

/** The pipeline view over route params held here, as the conversations screen holds them. */
export function PipelineAt({ switcher, start = {} }: PipelineAtProps) {
  const [params, setParams] = useState<PipelineParams>(start);
  return (
    <PipelineView
      switcher={switcher}
      params={params}
      onParams={(patch) => setParams((old) => ({ ...old, ...patch }))}
    />
  );
}
