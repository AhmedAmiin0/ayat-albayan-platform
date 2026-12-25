import type { LeadStatus } from '@ab/catalog';
import type { PipelineCardsPage } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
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
  /** Under 768 px: the owner filter and the More menu at the end of the chip row. */
  end: ReactNode;
}
