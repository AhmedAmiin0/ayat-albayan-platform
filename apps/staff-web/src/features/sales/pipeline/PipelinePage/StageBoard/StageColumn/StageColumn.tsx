import { Button, NuqtaGlyph, t } from '@ab/web-kit';
import { LeadCard } from '@/features/sales/pipeline/LeadCard';
import type { StageColumnProps } from './StageColumn.types';
import { stageColumnView } from './stage-column.helpers';

/**
 * One stage: its pinned heading (inside the board's scroll box), its first cards and show all.
 * The whole column takes a drop at any height.
 */
export function StageColumn(props: StageColumnProps) {
  const v = stageColumnView(props);
  return (
    <section
      aria-label={v.spoken}
      onDragOver={v.onDragOver}
      onDrop={v.onDrop}
      className="flex w-72 shrink-0 flex-col rounded-md bg-sunk"
    >
      <h2
        id={`pipeline-stage-${props.column.stage}`}
        tabIndex={-1}
        className="sticky top-0 z-1 flex items-center gap-1.5 rounded-t-md bg-sunk px-3 py-2.5 text-sm font-semibold"
      >
        <NuqtaGlyph shape={v.mark.glyph} />
        <span className="min-w-0 flex-1 wrap-anywhere">{v.label}</span>
        <span className="tabular-nums text-ink-3">{props.column.count}</span>
      </h2>
      <div className="grid flex-1 content-start gap-2 p-2">
        {props.column.cards.length === 0 && (
          <p className="px-1 py-4 text-center text-sm text-ink-3">{t.crm.pipeline.states.empty}</p>
        )}
        {props.column.cards.map((card) => (
          <LeadCard
            key={card.lead_id}
            card={card}
            {...props.ctx}
            draggable={props.ctx.canMove && card.locked === null}
            pending={props.ctx.pendingId === card.lead_id}
          />
        ))}
        {v.showAll !== null && (
          <Button variant="ghost" size="sm" onClick={() => props.onShowAll(props.column.stage)}>
            {v.showAll}
          </Button>
        )}
      </div>
    </section>
  );
}
