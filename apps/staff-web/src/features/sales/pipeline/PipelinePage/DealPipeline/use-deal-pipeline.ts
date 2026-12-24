import type { PipelineOwner } from '@ab/shared';
import { t, useNarrow } from '@ab/web-kit';
import { useState } from 'react';
import { fill, isolated, type PipelineTab } from '@/features/sales/pipeline/api';
import type { SearchPatch } from '@/features/sales/pipeline/PipelinePage/model/board.types';
import {
  PIPELINE_TABS_ID,
  pipelineTabs,
} from '@/features/sales/pipeline/PipelinePage/model/pipeline-context';
import {
  backOf,
  searchWith,
  walked,
  walkedOf,
} from '@/features/sales/pipeline/PipelinePage/model/pipeline-page.helpers';
import type { DealPipelineProps } from './DealPipeline.types';
import {
  dealColumns,
  dealContext,
  dealKind,
  dealsEmptyMine,
  dealsOnScreen,
  dealTabs,
  pickerOptions,
  stageName,
  toastViewOf,
} from './deal-pipeline.helpers';
import { useDealMove } from './use-deal-move';
import { useDealReads } from './use-deal-reads';

/** The deal page: the URL state, the reads, the move flow and the new deal dialog. */
export function useDealPipeline({ base, search, onSearch, onSourceChanged }: DealPipelineProps) {
  const narrow = useNarrow();
  const tab: PipelineTab = narrow ? 'list' : (search.tab ?? 'board');
  const r = useDealReads({ search, tab, onSourceChanged });
  const data = r.board.data;
  const m = useDealMove({
    board: data,
    onScreen: dealsOnScreen({ tab, page: r.page.data, board: data }),
  });
  const [adding, setAdding] = useState<{ stage: string | null } | null>(null);
  const go = (patch: SearchPatch) => onSearch(searchWith(search, patch, base));
  const viewStage = (stage: string) => go({ tab: 'list', stage });
  const ctx = dealContext(data, m);
  const kind = dealKind(ctx);
  return {
    ...{ board: r.board, errorText: r.errorText, narrow, tab, m, adding, data },
    ...{ tabsId: PIPELINE_TABS_ID, tabs: pipelineTabs() },
    head: {
      board: data,
      pipelines: pickerOptions(data),
      onOwner: (owner: PipelineOwner) => go({ owner }),
      onPipeline: (pipeline: string) => go({ pipeline, stage: undefined }),
      onNew: () => setAdding({ stage: null }),
    },
    body: {
      ...{ tabsId: PIPELINE_TABS_ID, tab, narrow, kind, columns: dealColumns(data) },
      emptyMine: dealsEmptyMine(data),
      onShowAllOwners: () => go({ owner: 'all' }),
      onShowStage: viewStage,
      onDrop: m.drop,
      onAdd: ctx.canMove ? (stage: string) => setAdding({ stage }) : undefined,
    },
    list: {
      ...{ stage: r.stage, tabs: dealTabs(data), page: r.page, kind, hasPrev: walked(search) },
      label: stageName(data, r.stage),
      onStage: (stage: string) => go({ stage }),
      onPrev: () => onSearch({ ...search, stage: r.stage, after: backOf(search) }),
      onNext: (cursor: string) =>
        onSearch({ ...search, stage: r.stage, after: [...walkedOf(search), cursor] }),
    },
    toastAction: toastViewOf(m.toast?.stage, viewStage),
    closeAdding: () => setAdding(null),
    added: (title: string) => {
      setAdding(null);
      m.notify(fill(t.crm.pipeline.deals.saved, { title: isolated(title) }));
    },
    setTab: (next: PipelineTab) => go({ tab: next }),
  };
}
