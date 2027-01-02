import { t } from '@ab/web-kit';
import type { DragEvent } from 'react';
import { fill } from '@/features/sales/pipeline/api';
import type { StageColumnProps } from './StageColumn.types';

const P = t.crm.pipeline;

/** The column's words and its drop target: any card dropped here asks to move to this stage. */
export function stageColumnView<C>({ column, onDrop }: StageColumnProps<C>) {
  const hidden = column.count - column.cards.length;
  const name = column.spoken ?? column.label;
  return {
    spoken: fill(P.card.column, { stage: name, count: String(column.count) }),
    addSpoken: fill(P.deals.addSpoken, { stage: name }),
    showAll: hidden > 0 ? fill(P.states.showAllCount, { n: String(column.count) }) : null,
    onDragOver: (e: DragEvent<HTMLElement>) => e.preventDefault(),
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      onDrop(column.key, e.dataTransfer.getData('text/plain'));
    },
  };
}
