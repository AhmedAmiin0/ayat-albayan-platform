import { crmPipelineBoardQuery, crmPipelineListQuery } from '@ab/client-core';
import type { LeadStatus } from '@ab/catalog';
import type { PipelineCardsPage, PipelineOwner } from '@ab/shared';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { usePagedQuery, useScreenFocused } from '@ab/mobile-kit';
import { pipelineCalls } from '@/inbox/leads/pipeline/pipeline-api';
import type { PipelineAccess } from '@/inbox/leads/pipeline/pipeline.types';
import { shownStage } from './pipeline-list.helpers';

const PAGE = 25;
const rowsOf = (page: PipelineCardsPage) => page.items;

/**
 * The board (counts, owner choices) and the shown stage's one list. Read again each time this
 * screen or the app comes back (staleTime 0, useScreenFocused), so a booking or a chat finished
 * elsewhere shows; nothing is read while the section is off or the key is missing.
 */
export function usePipelineReads(input: {
  access: PipelineAccess;
  owner: PipelineOwner | undefined;
  picked: LeadStatus | null;
}) {
  const focused = useScreenFocused();
  const on = input.access.read && focused;
  const board = useQuery({
    ...crmPipelineBoardQuery(pipelineCalls, input.owner),
    staleTime: 0,
    enabled: on,
    // A new owner keeps the last board on screen (counts, owner button) until its own arrives.
    placeholderData: keepPreviousData,
  });
  const stage = shownStage(input.picked, board.data);
  const owner = input.owner ?? board.data?.owner;
  const list = useInfiniteQuery({
    ...crmPipelineListQuery(pipelineCalls, { stage, owner, limit: PAGE }),
    staleTime: 0,
    enabled: on && board.data !== undefined,
    placeholderData: keepPreviousData,
  });
  return { board, stage, owner: owner ?? 'all', list, paged: usePagedQuery(list, rowsOf) };
}
