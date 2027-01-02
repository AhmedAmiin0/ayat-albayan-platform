import type { PipelineTab } from '@/features/sales/pipeline/api';
import type { StageListProps } from '@/features/sales/pipeline/PipelinePage/StageList';
import type {
  BoardColumn,
  CardKind,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface PipelineBodyProps<C> {
  tabsId: string;
  tab: PipelineTab;
  narrow: boolean;
  emptyMine: boolean;
  columns: readonly BoardColumn<C>[];
  kind: CardKind<C>;
  /** The list tab: the stage chips, the list and its pager. */
  list: StageListProps<C>;
  onShowAllOwners: () => void;
  onDrop: (stage: string, cardId: string) => void;
  onShowStage: (stage: string) => void;
  onAdd?: (stage: string) => void;
}
