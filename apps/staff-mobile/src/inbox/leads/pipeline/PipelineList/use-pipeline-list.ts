import type { PipelineCard } from '@ab/shared';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useTreeBase } from '@/core/nav/tree-base';
import { t } from '@ab/mobile-kit';
import { cardName } from '@/inbox/leads/pipeline/pipeline-words';
import { usePipelineAccess } from '@/inbox/leads/pipeline/use-pipeline-access';
import { stagePills, viewState } from './pipeline-list.helpers';
import { usePipelineFocus } from '@/inbox/leads/pipeline/hooks';
import { usePipelineMove } from './use-pipeline-move';
import { usePipelinePicks } from '@/inbox/leads/pipeline/hooks';
import { usePipelineReads } from './use-pipeline-reads';
import type { PipelineListProps } from './PipelineList.types';

const P = t.crm.pipeline;

/** The sales pipeline view: one stage at a time, the owner filter, the move sheet. */
export function usePipelineList({ params, onParams, watch }: PipelineListProps) {
  const access = usePipelineAccess();
  const base = useTreeBase();
  const time = { tz: useViewerTz(), cycle: useClockCycle() };
  const picks = usePipelinePicks({ params, onParams });
  const r = usePipelineReads({ access, owner: picks.owner, picked: picks.picked, watch });
  const { list, board } = r;
  const at = { isError: list.isError, isPending: list.isPending, at: list.dataUpdatedAt };
  const state = viewState(
    {
      board: board.data,
      boardAt: board.dataUpdatedAt,
      listNow: list.data?.pages.at(-1)?.server_now,
      owner: r.owner,
      list: { ...at, hasData: list.data !== undefined },
    },
    time,
  );
  const focus = usePipelineFocus();
  const move = usePipelineMove({
    base,
    clock: state.clock,
    watch,
    onLeft: (card) =>
      focus.aimAfter(
        r.paged.items.map((c) => c.lead_id),
        card.lead_id,
      ),
  });
  return {
    ...picks,
    ...state,
    access,
    data: board.data,
    reads: r,
    move,
    moveTitle: move.moving ? P.move.title.replace('{name}', cardName(move.moving.card)) : null,
    titleRef: focus.titleRef,
    returnFocus: focus.returnFocus,
    cardRef: focus.cardRef,
    pills: stagePills(board.data),
    retry: () => void board.refetch(),
    startMove: (card: PipelineCard) => {
      focus.aimAt(card.lead_id);
      move.start(card);
    },
  };
}
