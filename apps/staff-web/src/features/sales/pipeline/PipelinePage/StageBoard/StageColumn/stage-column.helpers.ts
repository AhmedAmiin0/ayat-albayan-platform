import { leadStatusStyle } from '@ab/money';
import { t } from '@ab/web-kit';
import type { DragEvent } from 'react';
import { fill, stageLabel } from '@/features/sales/pipeline/api';
import type { StageColumnProps } from './StageColumn.types';

const P = t.crm.pipeline;

/** The column's words and its drop target: any card dropped here asks to move to this stage. */
export function stageColumnView({ column, onDrop }: StageColumnProps) {
  const label = stageLabel(column.stage);
  const hidden = column.count - column.cards.length;
  return {
    label,
    mark: leadStatusStyle[column.stage],
    spoken: fill(P.card.column, { stage: label, count: String(column.count) }),
    showAll: hidden > 0 ? fill(P.states.showAllCount, { n: String(column.count) }) : null,
    onDragOver: (e: DragEvent<HTMLElement>) => e.preventDefault(),
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      onDrop(column.stage, e.dataTransfer.getData('text/plain'));
    },
  };
}
