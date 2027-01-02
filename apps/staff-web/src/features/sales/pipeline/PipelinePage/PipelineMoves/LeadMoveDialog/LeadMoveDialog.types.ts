import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { ActionTarget, PipelineBase } from '@/features/sales/pipeline/api';
import type { MoveRow } from '@/features/sales/pipeline/PipelinePage/MoveDialog';

export interface LeadMoveDialogProps {
  card: PipelineCard;
  base: PipelineBase;
  now: Date;
  /** A drop that was not free opens on that stage: a confirm shows at once. */
  focusStage: LeadStatus | null;
  pending: boolean;
  /** Why the last move did not land, worded; a new attempt clears it. */
  error: string | null;
  onMove: (stage: LeadStatus, confirmed: boolean) => void;
  onAction: (target: ActionTarget) => void;
  onClose: () => void;
}

/** One lead status of the dialog: its row, the server's answer and what an action opens. */
export interface StageRowView extends MoveRow {
  move: PipelineMove;
  target: ActionTarget | null;
}
