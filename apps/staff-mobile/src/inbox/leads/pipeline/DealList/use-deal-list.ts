import type { DealCard } from '@ab/shared';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { dealMoveTitle, dealTitle } from '@/inbox/leads/pipeline/deal-words';
import { usePipelineAccess } from '@/inbox/leads/pipeline/use-pipeline-access';
import { usePipelineFocus } from '@/inbox/leads/pipeline/hooks';
import { usePipelinePicks } from '@/inbox/leads/pipeline/hooks';
import { dealPills, dealViewState, pipelineItems, stagesOf } from './deal-list.helpers';
import type { DealListProps } from './DealList.types';
import { dealSheets } from './deal-sheets';
import { useDealCreate } from './use-deal-create';
import { useDealMove } from './use-deal-move';
import { useDealReads } from './use-deal-reads';

/**
 * The deals of one custom pipeline: the same stage row, owner sheet (with the pipeline picker),
 * move sheet and focus rules as the lead statuses, and the new-deal sheet.
 */
export function useDealList({ params, onParams, watch }: DealListProps) {
  const access = usePipelineAccess();
  const time = { tz: useViewerTz(), cycle: useClockCycle() };
  const picks = usePipelinePicks({ params, onParams });
  const reads = { access, pipeline: picks.pipeline, owner: picks.owner, stage: picks.stage, watch };
  const r = useDealReads(reads);
  const { board, list } = r;
  const at = { isError: list.isError, isPending: list.isPending, at: list.dataUpdatedAt };
  const state = dealViewState(
    {
      board: board.data,
      boardError: board.error,
      boardAt: board.dataUpdatedAt,
      contacts: access.contacts,
      owner: r.owner,
      list: { ...at, hasData: list.data !== undefined },
    },
    time,
  );
  const focus = usePipelineFocus();
  const stages = stagesOf(board.data);
  const ids = r.paged.items.map((c) => c.deal_id);
  const pipelines = {
    items: pipelineItems(board.data),
    value: board.data?.pipeline.id ?? '',
    onPick: picks.pickPipeline,
  };
  const move = useDealMove({ stages, watch, onLeft: (c) => focus.aimAfter(ids, c.deal_id) });
  return {
    ...picks,
    ...state,
    reads: r,
    data: board.data,
    stages,
    move,
    moveTitle: move.moving ? dealMoveTitle(dealTitle(move.moving)) : null,
    pills: dealPills(board.data),
    ownersOpen: picks.owners,
    shownStage: r.stage ?? '',
    ...dealSheets({ board: board.data, owner: r.owner, stage: r.stage, stages, pipelines }),
    focus,
    ...useDealCreate(move.say, watch),
    retry: () => void board.refetch(),
    startMove: (card: DealCard) => {
      focus.aimAt(card.deal_id);
      move.start(card);
    },
  };
}
