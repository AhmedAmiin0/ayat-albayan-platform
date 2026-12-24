import { crmPipelineBoardQuery, crmPipelinePageQuery } from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { LeadStatus } from '@ab/catalog';
import type { PipelineSearch, PipelineTab } from '@/features/sales/pipeline/api';
import { pipelineCalls, sourceAware } from '@/features/sales/pipeline/api';
import { leadStageOf, stageOf } from './model/pipeline-page.helpers';

const PAGE = 25;

interface ReadsAsk {
  readable: boolean;
  search: PipelineSearch;
  tab: PipelineTab;
  onSourceChanged: () => void;
}

/** The board (counts, first cards, owners) and, on the list tab, one page of the stage. */
export function usePipelineReads({ readable, search, tab, onSourceChanged }: ReadsAsk) {
  const board = useQuery({
    ...sourceAware(crmPipelineBoardQuery(pipelineCalls, search.owner), onSourceChanged),
    enabled: readable,
    placeholderData: keepPreviousData,
  });
  const stage: LeadStatus = stageOf(leadStageOf(search.stage), board.data);
  const cursor = search.after?.[search.after.length - 1];
  const page = useQuery({
    ...crmPipelinePageQuery(pipelineCalls, { stage, owner: search.owner, limit: PAGE, cursor }),
    enabled: readable && tab === 'list' && board.data !== undefined,
    placeholderData: keepPreviousData,
  });
  return { board, stage, page };
}
