import { regularAwayLine, standInTeachersQuery } from '@ab/client-core';
import type { CoverRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';
import type { Candidate } from '@/teaching/stand-in/leave-words.types';
import type { Candidates } from '@/teaching/stand-in/candidates.types';

const WORDS = t.hr.standIn.change;

const proposalOf = ({ proposed }: CoverRow): readonly Candidate[] =>
  proposed === null ? [] : [proposed];

/** Asked only while a stand-in is being chosen and somebody fits. */
export function useCandidates(row: CoverRow, choosing: boolean): Candidates {
  const query = useQuery({
    ...standInTeachersQuery(call, row.lesson.id),
    enabled: choosing && row.proposed !== null,
  });
  const items = query.data?.items;
  return {
    list: items ?? proposalOf(row),
    count: items?.length ?? null,
    pending: query.isLoading,
    regularAway: regularAwayLine({ lesson: row.lesson, answer: query.data, words: WORDS }),
    failed: query.isError,
    retry: () => void query.refetch(),
  };
}
