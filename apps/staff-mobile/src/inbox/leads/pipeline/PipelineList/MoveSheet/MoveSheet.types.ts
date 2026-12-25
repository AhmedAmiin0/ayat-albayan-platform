import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { SheetProps } from '@ab/mobile-kit';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';

export interface MoveSheetProps {
  /** The card being moved; null = closed. */
  card: PipelineCard | null;
  /** A confirm answer replaces the stage list in the same sheet. */
  confirm: PipelineMove | null;
  busy: boolean;
  clock: PipelineClock;
  returnFocus: NonNullable<SheetProps['returnFocus']>;
  onPick: (move: PipelineMove) => void;
  onConfirm: (move: PipelineMove) => void;
  onBack: () => void;
  onClose: () => void;
}
