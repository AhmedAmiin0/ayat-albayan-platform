import type { LeadStatus } from '@ab/catalog';
import type {
  CardsContext,
  StageCards,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageColumnProps {
  column: StageCards;
  ctx: CardsContext;
  onDrop: (stage: LeadStatus, leadId: string) => void;
  onShowAll: (stage: LeadStatus) => void;
}
