import type { LeadStatus } from '@ab/catalog';
import type { PipelineTab } from '@/features/sales/pipeline/api';
import type { StageListProps } from '@/features/sales/pipeline/PipelinePage/StageList';
import type {
  StageCards,
  CardsContext,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface PipelineBodyProps {
  tabsId: string;
  tab: PipelineTab;
  narrow: boolean;
  emptyMine: boolean;
  columns: readonly StageCards[];
  ctx: CardsContext;
  /** The list tab: the stage chips, the list and its pager. */
  list: StageListProps;
  onShowAllOwners: () => void;
  onDrop: (stage: LeadStatus, leadId: string) => void;
  onShowStage: (stage: LeadStatus) => void;
}
