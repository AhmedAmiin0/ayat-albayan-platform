import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard, PipelineOwner } from '@ab/shared';
import { useNarrow, usePermissions } from '@ab/web-kit';
import { usePipelineOn, type PipelineTab } from '@/features/sales/pipeline/api';
import type { PipelinePageProps } from './PipelinePage.types';
import { cardsContext, onScreenOf, PIPELINE_TABS_ID, pipelineTabs } from './model/pipeline-context';
import {
  columnsOf,
  countsOf,
  emptyMine,
  registerOf,
  searchWith,
  toastActionOf,
  walked,
  walkedOf,
} from './model/pipeline-page.helpers';

/** One page back; none left writes no `after` at all. */
const backOf = (search: PipelinePageProps['search']) => {
  const back = walkedOf(search).slice(0, -1);
  return back.length > 0 ? back : undefined;
};
import { usePipelineMove } from './use-pipeline-move';
import { usePipelineReads } from './use-pipeline-reads';

interface Patch {
  tab?: PipelineTab;
  stage?: LeadStatus;
  owner?: PipelineOwner;
}

/** The page: switch and key, the URL state, the reads and the move flow. */
export function usePipelinePage({ base, search, onSearch }: PipelinePageProps) {
  const { can } = usePermissions();
  const readable = usePipelineOn() && can('pipeline.read');
  const narrow = useNarrow();
  const tab: PipelineTab = narrow ? 'list' : (search.tab ?? 'board');
  const { board, stage, page } = usePipelineReads({ readable, search, tab });
  const data = board.data;
  const onScreen = onScreenOf({ tab, page: page.data, board: data });
  const onMove = (card: PipelineCard) => m.open(card);
  const ctx = cardsContext({ base, board: data, pendingId: null, onMove });
  const m = usePipelineMove({ now: ctx.now, onScreen });
  const go = (patch: Patch) => onSearch(searchWith(search, patch, base));
  const viewStage = (next: LeadStatus) => go({ tab: 'list', stage: next });
  const cards = { ...ctx, pendingId: m.pendingId };
  return {
    ...{ readable, narrow, tab, board, page, stage, ctx: cards, m, counts: countsOf(data) },
    tabsId: PIPELINE_TABS_ID,
    tabs: pipelineTabs(),
    hasPrev: walked(search),
    register: registerOf(m.registering),
    toastAction: toastActionOf(m.toast, viewStage),
    body: {
      ...{ tabsId: PIPELINE_TABS_ID, tab, narrow, emptyMine: emptyMine(data), ctx: cards },
      columns: columnsOf(data),
      onShowAllOwners: () => go({ owner: 'all' }),
      onShowStage: viewStage,
      onDrop: (to: LeadStatus, id: string) => m.drop(data, { to, id }),
    },
    setTab: (next: PipelineTab) => go({ tab: next }),
    setStage: (next: LeadStatus) => go({ stage: next }),
    setOwner: (owner: PipelineOwner) => go({ owner }),
    prev: () => onSearch({ ...search, stage, after: backOf(search) }),
    next: (cursor: string) => onSearch({ ...search, stage, after: [...walkedOf(search), cursor] }),
  };
}
