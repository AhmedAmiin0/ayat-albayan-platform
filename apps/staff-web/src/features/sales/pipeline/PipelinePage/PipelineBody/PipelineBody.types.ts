import type { LeadStatus } from '@ab/catalog';
import type { ReactNode } from 'react';
import type { PipelineTab } from '@/features/sales/pipeline/api';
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
  /** The list tab's content (the stage chips, the list and its pager). */
  list: ReactNode;
  onShowAllOwners: () => void;
  onDrop: (stage: LeadStatus, leadId: string) => void;
  onShowStage: (stage: LeadStatus) => void;
}
