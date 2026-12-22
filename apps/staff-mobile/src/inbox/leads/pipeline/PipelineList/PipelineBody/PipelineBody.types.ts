import type { usePipelineList } from '@/inbox/leads/pipeline/PipelineList/use-pipeline-list';

export interface PipelineBodyProps {
  v: ReturnType<typeof usePipelineList>;
}
