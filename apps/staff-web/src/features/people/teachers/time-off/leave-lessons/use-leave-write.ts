import { useMutation, useQueryClient } from '@tanstack/react-query';
import { leaveWriteKeys } from './leave-write-keys';
import type { LeaveWrite } from './leave-lessons.types';
import { useLeaveLessonsOn } from './use-leave-lessons-on';

/** Add, change or delete days off; every list that shows them is read again before `onSaved`. */
export function useLeaveWrite<In, Out>({ teacherId, send, onSaved }: LeaveWrite<In, Out>) {
  const queryClient = useQueryClient();
  const on = useLeaveLessonsOn();
  return useMutation({
    mutationFn: send,
    onSuccess: async (saved) => {
      const keys = leaveWriteKeys(teacherId, on);
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onSaved(saved);
    },
  });
}
