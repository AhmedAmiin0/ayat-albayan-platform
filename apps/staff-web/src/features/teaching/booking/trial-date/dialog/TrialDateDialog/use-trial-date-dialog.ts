import type { TrialHistory } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { trialHistoryQuery } from '@/features/teaching/booking/trial-date/api';
import { trialDateDraft, trialHint } from '@/features/teaching/booking/trial-date/dialog/draft';
import type { TrialDateDialogProps, TrialStart } from './TrialDateDialog.types';

/** The first draft is held, so a refetch after the booking keeps the done panel. */
function useHeldStart(data: TrialHistory | undefined, props: TrialDateDialogProps) {
  const [start, setStart] = useState<TrialStart | null>(null);
  const { student, facts } = props;
  if (!start && data?.allowed)
    setStart({ draft: trialDateDraft({ student, history: data, facts }), hint: trialHint(data) });
  return start;
}

export function useTrialDateDialog(props: TrialDateDialogProps) {
  const history = useQuery(trialHistoryQuery(props.student.id, props.mode));
  const start = useHeldStart(history.data, props);
  const waiting = start === null;
  return {
    history,
    start,
    blocked: waiting && history.data?.allowed === false,
    loading: waiting && history.isPending,
    failed: waiting && history.isError,
    retry: () => void history.refetch(),
  };
}
