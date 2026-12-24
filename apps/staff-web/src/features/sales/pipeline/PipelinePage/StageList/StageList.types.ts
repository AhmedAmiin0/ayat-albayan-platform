import type { TabOption } from '@ab/web-kit';
import type { UseQueryResult } from '@tanstack/react-query';
import type { CardKind, ListPage } from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageListProps<C> {
  stage: string;
  /** The stage chips with their counts (and a lead status's mark). */
  tabs: TabOption<string>[];
  page: UseQueryResult<ListPage<C>>;
  kind: CardKind<C>;
  hasPrev: boolean;
  onStage: (stage: string) => void;
  onPrev: () => void;
  onNext: (cursor: string) => void;
}
