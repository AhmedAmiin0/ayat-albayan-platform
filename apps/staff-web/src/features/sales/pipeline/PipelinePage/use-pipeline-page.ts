import type { PipelineCard, PipelineOwner } from '@ab/shared';
import { useNarrow, usePermissions } from '@ab/web-kit';
import {
  stageLabel,
  usePipelineOn,
  usePipelineSource,
  type PipelineTab,
} from '@/features/sales/pipeline/api';
import type { PipelinePageProps } from './PipelinePage.types';
import type { SearchPatch } from './model/board.types';
import { leadKind } from './model/lead-kind';
import { stageTabs } from './model/lead-tabs';
import { cardsContext, onScreenOf, PIPELINE_TABS_ID, pipelineTabs } from './model/pipeline-context';
import {
  columnsOf,
  countsOf,
  emptyMine,
  leadStageOf,
  registerOf,
  searchWith,
  toastActionOf,
  backOf,
  walked,
  walkedOf,
} from './model/pipeline-page.helpers';
import { usePipelineMove } from './use-pipeline-move';
import { usePipelineReads } from './use-pipeline-reads';
import { useSourceNotice } from './use-source-notice';

/** The page: switch, key and stage source, the URL state, the reads and the move flow. */
export function usePipelinePage({ base, search, onSearch }: PipelinePageProps) {
  const { can } = usePermissions();
  const readable = usePipelineOn() && can('pipeline.read');
  const custom = usePipelineSource() === 'custom';
  const source = useSourceNotice();
  const narrow = useNarrow();
  const tab: PipelineTab = narrow ? 'list' : (search.tab ?? 'board');
  const leads = { readable: readable && !custom, search, tab, onSourceChanged: source.changed };
  const { board, stage, page } = usePipelineReads(leads);
  const data = board.data;
  const onScreen = onScreenOf({ tab, page: page.data, board: data });
  const onMove = (card: PipelineCard) => m.open(card);
  const ctx = cardsContext({ base, board: data, pendingId: null, onMove });
  const m = usePipelineMove({ now: ctx.now, onScreen });
  const go = (patch: SearchPatch) => onSearch(searchWith(search, patch, base));
  const dropOn = (key: string, id: string) => {
    const to = leadStageOf(key);
    if (to !== undefined) m.drop(data, { to, id });
  };
  const viewStage = (next: string) => go({ tab: 'list', stage: next });
  const cards = { ...ctx, pendingId: m.pendingId };
  const kind = leadKind(cards);
  return {
    ...{ readable, custom, source, narrow, tab, board, page, stage, ctx: cards, m },
    settingsNote: can('settings.write'),
    tabsId: PIPELINE_TABS_ID,
    tabs: pipelineTabs(),
    register: registerOf(m.registering),
    toastAction: toastActionOf(m.toast, viewStage),
    body: {
      ...{ tabsId: PIPELINE_TABS_ID, tab, narrow, emptyMine: emptyMine(data), kind },
      columns: columnsOf(data),
      onShowAllOwners: () => go({ owner: 'all' }),
      onShowStage: viewStage,
      onDrop: (to: string, id: string) => dropOn(to, id),
    },
    list: {
      ...{ stage, tabs: stageTabs(countsOf(data)), page, kind, hasPrev: walked(search) },
      label: stageLabel(stage),
      onStage: (next: string) => go({ stage: next }),
      onPrev: () => onSearch({ ...search, stage, after: backOf(search) }),
      onNext: (cursor: string) =>
        onSearch({ ...search, stage, after: [...walkedOf(search), cursor] }),
    },
    setTab: (next: PipelineTab) => go({ tab: next }),
    setOwner: (owner: PipelineOwner) => go({ owner }),
  };
}
