import type {
  BoardColumn,
  CardKind,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';

export interface StageBoardProps<C> {
  columns: readonly BoardColumn<C>[];
  kind: CardKind<C>;
  onDrop: (stage: string, cardId: string) => void;
  onShowAll: (stage: string) => void;
  /** A column's "add" (custom pipelines only). */
  onAdd?: (stage: string) => void;
}
