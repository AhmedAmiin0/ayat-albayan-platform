import type { LeadStatus } from '@ab/catalog';
import type { PipelineCardsPage } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { CardsContext } from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageListProps {
  stage: LeadStatus;
  counts: Readonly<Record<LeadStatus, number>>;
  page: UseQueryResult<PipelineCardsPage>;
  ctx: CardsContext;
  hasPrev: boolean;
  onStage: (stage: LeadStatus) => void;
  onPrev: () => void;
  onNext: (cursor: string) => void;
}
