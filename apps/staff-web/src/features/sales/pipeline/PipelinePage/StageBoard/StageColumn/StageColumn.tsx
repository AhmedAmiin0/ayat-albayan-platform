import { Fragment } from 'react';
import { Button, NuqtaGlyph, t } from '@ab/web-kit';
import type { StageColumnProps } from './StageColumn.types';
import { stageColumnView } from './stage-column.helpers';

/**
 * One stage: its pinned heading (inside the board's scroll box), its first cards and show all.
 * The whole column takes a drop at any height.
 */
export function StageColumn<C>(props: StageColumnProps<C>) {
  const v = stageColumnView(props);
  const { column, kind } = props;
  return (
    <section
      aria-label={v.spoken}
      onDragOver={v.onDragOver}
      onDrop={v.onDrop}
      className="flex w-72 shrink-0 flex-col rounded-md bg-sunk"
    >
      <h2
        id={`pipeline-stage-${column.key}`}
        tabIndex={-1}
        className="sticky top-0 z-1 flex items-center gap-1.5 rounded-t-md bg-sunk px-3 py-2.5 text-sm font-semibold"
      >
        {column.mark !== null && <NuqtaGlyph shape={column.mark.glyph} />}
        <span className="min-w-0 flex-1 wrap-anywhere">{column.label}</span>
        <span className="tabular-nums text-ink-3">{column.count}</span>
      </h2>
      <div className="grid flex-1 content-start gap-2 p-2">
        {props.onAdd !== undefined && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={v.addSpoken}
            onClick={() => props.onAdd?.(column.key)}
          >
            {t.crm.pipeline.deals.add}
          </Button>
        )}
        {column.cards.length === 0 && (
          <p className="px-1 py-4 text-center text-sm text-ink-3">{kind.emptyText}</p>
        )}
        {column.cards.map((card) => (
          <Fragment key={kind.keyOf(card)}>{kind.render(card, true)}</Fragment>
        ))}
        {v.showAll !== null && (
          <Button variant="ghost" size="sm" onClick={() => props.onShowAll(column.key)}>
            {v.showAll}
          </Button>
        )}
      </div>
    </section>
  );
}
