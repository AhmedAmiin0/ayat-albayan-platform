import type { TabOption } from '@ab/web-kit';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { CardKind, ListPage } from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageListProps<C> {
  stage: string;
  /** The stage's name: the list's spoken name. */
  label: string;
  /** The stage chips with their counts (and a lead status's mark). */
  tabs: TabOption<string>[];
  page: UseQueryResult<ListPage<C>>;
  kind: CardKind<C>;
  hasPrev: boolean;
  onStage: (stage: string) => void;
  onPrev: () => void;
  onNext: (cursor: string) => void;
  /** Under 768 px: the owner filter and the More menu at the end of the chip row. */
  end: ReactNode;
}
