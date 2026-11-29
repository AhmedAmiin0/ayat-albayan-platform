import type { TimeOffCreate } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { addTimeOff, timeOffQuery } from '@/features/people/teachers/api';
import { emptyTimeOffDraft, toTimeOffBody, type TimeOffDraft } from './time-off';

export function useTimeOffDialog(teacherId: string, onClose: () => void) {
  const queryClient = useQueryClient();
  const formId = useId();
  const [draft, setDraft] = useState(emptyTimeOffDraft);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<TimeOffDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const add = useMutation({
    mutationFn: (body: TimeOffCreate) => addTimeOff(teacherId, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: timeOffQuery(teacherId).queryKey });
      onClose();
    },
    onError: () => setError(t.common.error),
  });

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const result = toTimeOffBody(draft);
    setError(result.ok ? null : result.error);
    if (result.ok) add.mutate(result.body);
  };
  return { formId, draft, set, error, add, submit };
}
