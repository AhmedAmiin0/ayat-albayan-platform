import { QueryState, Tabs, t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import { stageLabel } from '@/features/sales/pipeline/api';
import { LeadCard } from '@/features/sales/pipeline/LeadCard';
import type { StageListProps } from './StageList.types';
import { stageTabs } from './stage-list.helpers';
import { StagePager } from './StagePager';

/** One stage as a list, one card a row, 25 a page by keyset; the stage chips above it. */
export function StageList(props: StageListProps) {
  const { page, ctx } = props;
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Tabs
            label={t.crm.pipeline.stages}
            tabs={stageTabs(props.counts)}
            value={props.stage}
            onChange={props.onStage}
            className="mb-0"
          />
        </div>
        {props.end}
      </div>
      <TableBox className="overflow-x-auto">
        <QueryState query={page} rows={6} errorText={t.crm.pipeline.states.failed}>
          {(data) => (
            <ul aria-label={stageLabel(props.stage)} className="grid gap-2 p-2">
              {data.items.length === 0 && (
                <li className="px-1 py-6 text-center text-sm text-ink-3">
                  {t.crm.pipeline.states.empty}
                </li>
              )}
              {data.items.map((card) => (
                <li key={card.lead_id} className="min-w-0">
                  <LeadCard
                    card={card}
                    {...ctx}
                    draggable={false}
                    pending={ctx.pendingId === card.lead_id}
                  />
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </TableBox>
      <StagePager
        hasPrev={props.hasPrev}
        next={page.data?.next_cursor ?? null}
        onPrev={props.onPrev}
        onNext={props.onNext}
      />
    </>
  );
}
