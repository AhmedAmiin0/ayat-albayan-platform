import { invalidateKeys, myPapersQuery } from '@ab/client-core';
import type { StaffPaper, StaffPapers } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { myPaperWrites } from '@/account/staff/staff-api';
import type { PaperSending } from './MyPapersScreen.types';

const { add } = myPaperWrites;
const { queryKey } = myPapersQuery(call);

/** The newest first, as the server answers; a live read may have brought the paper already. */
const withPaper = (paper: StaffPaper) => (list: StaffPapers | undefined) =>
  list && { ...list, papers: [paper, ...list.papers.filter(({ id }) => id !== paper.id)] };

/** The paper on its way. It belongs to the screen, so no form that closes takes its end along. */
export function usePaperSending(onSent: () => void): PaperSending {
  const client = useQueryClient();
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: add.mutationFn,
    onSuccess: (paper) => {
      // The next read can be slow, or fail: until one ends the kind would still be asked for, and
      // a paper that is there would be sent again.
      client.setQueryData(queryKey, withPaper(paper));
      onSent();
    },
    // Also after a failure: without an answer the paper may be there already. Not awaited, or a
    // slow read of the list would hold back the failure, and the page, after the answer came.
    onSettled: () => void invalidateKeys(client, add.staleKeys()),
  });
  return { send: mutate, reset, isPending, error };
}
