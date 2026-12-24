import { crmDealBoardQuery, crmDealListQuery } from '@ab/client-core';
import type { DealCardsPage, PipelineOwner } from '@ab/shared';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { usePagedQuery, useScreenFocused } from '@ab/mobile-kit';
import { dealCalls } from '@/inbox/leads/pipeline/deal-api';
import { readsDeals, watched } from '@/inbox/leads/pipeline/pipeline-source';
import type { PipelineAccess, SourceWatch } from '@/inbox/leads/pipeline/pipeline.types';
import { dealListAsk, listReady, shownDealStage } from './deal-list.helpers';

const PAGE = 25;
const rowsOf = (page: DealCardsPage) => page.items;

interface DealReadsInput {
  access: PipelineAccess;
  pipeline: string | undefined;
  owner: PipelineOwner | undefined;
  stage: string | null;
  watch: SourceWatch;
}

/**
 * The chosen pipeline's board (none or unknown: the first usable one) and the shown stage's one
 * list. Read again each time this screen or the app comes back (staleTime 0); nothing is asked
 * while the section is off, lead statuses are the source, or contacts.read is missing.
 */
export function useDealReads(input: DealReadsInput) {
  const { watch } = input;
  const focused = useScreenFocused();
  const on = readsDeals(input.access) && focused;
  const boardQuery = crmDealBoardQuery(dealCalls, { pipeline: input.pipeline, owner: input.owner });
  const board = useQuery({
    ...boardQuery,
    queryFn: watched(boardQuery.queryFn, watch),
    staleTime: 0,
    enabled: on,
    // A new owner or pipeline keeps the last board on screen until its own arrives.
    placeholderData: keepPreviousData,
  });
  const stage = shownDealStage(input.stage, board.data);
  const owner = input.owner ?? board.data?.owner;
  const ask = { ...dealListAsk(board.data, stage), owner, limit: PAGE };
  const listQuery = crmDealListQuery(dealCalls, ask);
  const list = useInfiniteQuery({
    ...listQuery,
    queryFn: watched(listQuery.queryFn, watch),
    staleTime: 0,
    enabled: on && listReady(ask),
    placeholderData: keepPreviousData,
  });
  return { board, stage, owner: owner ?? 'all', list, paged: usePagedQuery(list, rowsOf) };
}
