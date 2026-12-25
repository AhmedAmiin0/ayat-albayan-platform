import type {
  BoardColumn,
  CardKind,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageColumnProps<C> {
  column: BoardColumn<C>;
  kind: CardKind<C>;
  onDrop: (stage: string, cardId: string) => void;
  onShowAll: (stage: string) => void;
  /** "add" under the heading: custom pipelines only, for a viewer who may write. */
  onAdd?: (stage: string) => void;
}
