import type { PipelineCard } from '@ab/shared';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useTreeBase } from '@/core/nav/tree-base';
import { usePipelineAccess } from '@/inbox/leads/pipeline/use-pipeline-access';
import { stagePills, viewState } from './pipeline-list.helpers';
import { usePipelineFocus } from './use-pipeline-focus';
import { usePipelineMove } from './use-pipeline-move';
import { usePipelinePicks } from './use-pipeline-picks';
import { usePipelineReads } from './use-pipeline-reads';

/** The sales pipeline view: one stage at a time, the owner filter, the move sheet. */
export function usePipelineList() {
  const access = usePipelineAccess();
  const base = useTreeBase();
  const time = { tz: useViewerTz(), cycle: useClockCycle() };
  const picks = usePipelinePicks();
  const r = usePipelineReads({ access, owner: picks.owner, picked: picks.picked });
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
    onLeft: (card) => focus.aimAfter(r.paged.items, card),
  });
  return {
    ...picks,
    ...state,
    access,
    data: board.data,
    reads: r,
    move,
    titleRef: focus.titleRef,
    returnFocus: focus.returnFocus,
    cardRef: focus.cardRef,
    pills: stagePills(board.data),
    retry: () => void board.refetch(),
    startMove: (card: PipelineCard) => {
      focus.aimAt(card);
      move.start(card);
    },
  };
}
