import { crmPipelineBoardQuery, crmPipelinePageQuery } from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { LeadStatus } from '@ab/catalog';
import type { PipelineBoard } from '@ab/shared';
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

/**
 * The default stage, kept from the first board (React's «state from the previous render»): a lead
 * landing in an earlier stage later never switches the list under the person reading it.
 */
function useHeldStage(board: PipelineBoard | undefined): LeadStatus {
  const [first, setFirst] = useState<LeadStatus | null>(null);
  const auto = stageOf(undefined, board);
  if (first === null && board !== undefined) setFirst(auto);
  return first ?? auto;
}

/** The board (counts, first cards, owners) and, on the list tab, one page of the stage. */
export function usePipelineReads({ readable, search, tab, onSourceChanged }: ReadsAsk) {
  const board = useQuery({
    ...sourceAware(crmPipelineBoardQuery(pipelineCalls, search.owner), onSourceChanged),
    enabled: readable,
    placeholderData: keepPreviousData,
  });
  const held = useHeldStage(board.data);
  const stage: LeadStatus = leadStageOf(search.stage) ?? held;
  const cursor = search.after?.[search.after.length - 1];
  const page = useQuery({
    ...crmPipelinePageQuery(pipelineCalls, { stage, owner: search.owner, limit: PAGE, cursor }),
    enabled: readable && tab === 'list' && board.data !== undefined,
    placeholderData: keepPreviousData,
  });
  return { board, stage, page };
}
