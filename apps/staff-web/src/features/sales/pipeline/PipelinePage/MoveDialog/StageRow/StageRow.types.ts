import type { StageRowView } from '@/features/sales/pipeline/PipelinePage/MoveDialog/MoveDialog.types';

export interface StageRowProps {
  row: StageRowView;
  disabled: boolean;
  onPick: (row: StageRowView) => void;
}
