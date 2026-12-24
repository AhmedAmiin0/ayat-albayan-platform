import type { DealBoard } from '@ab/shared';
import type { useDealMove } from '@/features/sales/pipeline/PipelinePage/DealPipeline/use-deal-move';

export interface DealMovesProps {
  m: ReturnType<typeof useDealMove>;
  board: DealBoard | undefined;
  /** The new deal dialog, on a stage ("add") or on none ("new deal"). */
  adding: { stage: string | null } | null;
  onAdded: (title: string) => void;
  onCloseAdding: () => void;
  toastAction: { label: string; onClick: () => void } | undefined;
}
