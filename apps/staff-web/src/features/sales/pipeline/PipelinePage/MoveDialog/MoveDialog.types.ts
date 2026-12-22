import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { ActionTarget, PipelineBase } from '@/features/sales/pipeline/api';

export interface MoveDialogProps {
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

/** One stage of the dialog, worded for the viewer. */
export interface StageRowView {
  move: PipelineMove;
  label: string;
  /** current and refused: a plain row with this text (never a disabled button). */
  text: string | null;
  /** action: what it opens and what happens next, under its button. */
  opens: string | null;
  note: string | null;
  target: ActionTarget | null;
}
