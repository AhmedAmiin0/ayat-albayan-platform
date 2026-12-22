import type { PipelineCard } from '@ab/shared';
import type { MoveSheetProps } from '@/inbox/leads/pipeline/PipelineList/MoveSheet/MoveSheet.types';

export type MoveBodyProps = Omit<MoveSheetProps, 'card' | 'returnFocus' | 'onClose'> & {
  card: PipelineCard;
};
