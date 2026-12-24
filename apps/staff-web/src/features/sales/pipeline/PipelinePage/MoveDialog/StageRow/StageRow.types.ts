import type { MoveRow } from '@/features/sales/pipeline/PipelinePage/MoveDialog/MoveDialog.types';

export interface StageRowProps {
  row: MoveRow;
  disabled: boolean;
  onPick: (key: string) => void;
}
