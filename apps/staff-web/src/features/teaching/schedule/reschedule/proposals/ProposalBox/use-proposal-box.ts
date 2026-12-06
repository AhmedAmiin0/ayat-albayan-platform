import { routeForm } from '@ab/client-core';
import { isFamilyRequest, lessonProposalRoutes, type ProposalReject } from '@ab/schedule';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import {
  approveProposal,
  conflictsOf,
  LESSON_ERROR_TEXT,
  LESSONS_KEY,
  rejectProposal,
} from '@/features/teaching/schedule/api';
import { proposalWords } from '@/features/teaching/schedule/reschedule/proposals/proposal-words';
import type { ProposalBoxProps } from './ProposalBox.types';

const P = t.lessons.proposal;
const NOTE_WORDS = {
  label: P.decisionNote,
  hint: P.decisionNoteHint,
  placeholder: P.decisionNotePlaceholder,
};

/** Accepting is a reschedule, so a clash shows the usual notice and needs a reason (R-SCH-08). */
export function useProposalBox({ lesson, onDone }: ProposalBoxProps) {
  const queryClient = useQueryClient();
  const proposal = lesson.pending_proposal;
  const id = proposal?.id ?? '';
  const words = proposalWords(isFamilyRequest(proposal));
  const done = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
    onDone(message);
  };
  const approve = useMutation({
    mutationFn: (override?: string) => approveProposal({ id, override }),
    onSuccess: () => done(words.approved),
  });
  const reject = useMutation({
    mutationFn: (body: ProposalReject) => rejectProposal({ id, note: body.note || undefined }),
    onSuccess: () => done(words.rejected),
  });
  const form = useAppForm(
    routeForm({
      route: lessonProposalRoutes.reject,
      defaultValues: { note: '' },
      send: reject.mutateAsync,
    }),
  );
  const rejecting = useSelector(form.store, (s) => s.isSubmitting);
  const formId = useId();
  return {
    form,
    formId,
    rejectButton: {
      form: formId,
      label: words.reject,
      variant: 'secondary',
      blocked: approve.isPending,
    } as const,
    proposal,
    words,
    approve,
    conflicts: conflictsOf(approve.error),
    busy: approve.isPending || rejecting,
    messages: LESSON_ERROR_TEXT,
    title: P.title,
    noteWords: NOTE_WORDS,
  };
}
