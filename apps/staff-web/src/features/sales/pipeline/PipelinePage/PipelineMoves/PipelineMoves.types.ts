import type { RegisterThread } from '@/features/messaging/inbox';
import type { PipelineBase } from '@/features/sales/pipeline/api';
import type { usePipelineMove } from '@/features/sales/pipeline/PipelinePage/use-pipeline-move';

export interface PipelineMovesProps {
  m: ReturnType<typeof usePipelineMove>;
  base: PipelineBase;
  now: Date;
  register: RegisterThread | null;
  toastAction: { label: string; onClick: () => void } | undefined;
}
