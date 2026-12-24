import { crmDealBoardQuery, crmDealPageQuery } from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  dealCalls,
  dealFailureOf,
  sourceAware,
  type PipelineSearch,
  type PipelineTab,
} from '@/features/sales/pipeline/api';
import { boardErrorText, dealStageOf } from './deal-pipeline.helpers';

const PAGE = 25;

interface ReadsAsk {
  search: PipelineSearch;
  tab: PipelineTab;
  onSourceChanged: () => void;
}

/**
 * The chosen pipeline's board (none or unknown: the server's first usable one) and, on the list
 * tab, one page of the stage; both under the deal keys.
 */
export function useDealReads({ search, tab, onSourceChanged }: ReadsAsk) {
  const ask = { pipeline: search.pipeline, owner: search.owner };
  const board = useQuery({
    ...sourceAware(crmDealBoardQuery(dealCalls, ask), onSourceChanged),
    placeholderData: keepPreviousData,
  });
  const pipeline = board.data?.pipeline.id ?? '';
  const stage = dealStageOf(search.stage, board.data);
  const cursor = search.after?.[search.after.length - 1];
  const pageAsk = { pipeline, stage, owner: search.owner, limit: PAGE, cursor };
  const page = useQuery({
    ...sourceAware(crmDealPageQuery(dealCalls, pageAsk), onSourceChanged),
    enabled: tab === 'list' && stage !== '',
    placeholderData: keepPreviousData,
  });
  const failure = board.error === null ? null : dealFailureOf(board.error);
  return { board, page, pipeline, stage, errorText: boardErrorText(failure) };
}
