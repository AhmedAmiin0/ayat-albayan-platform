import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, useClock } from '@ab/web-kit';
import { removeTimeOff, timeOffQuery } from '@/features/people/teachers/api';
import type { PendingDelete, TimeOffListProps } from './TimeOffList.types';

export function useTimeOffList({ teacherId }: TimeOffListProps) {
  const clock = useClock();
  const queryClient = useQueryClient();
  const list = useQuery(timeOffQuery(teacherId));
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => removeTimeOff(teacherId, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: timeOffQuery(teacherId).queryKey });
      setPending(null);
    },
  });
  const confirmDelete = pending && {
    title: t.availability.timeOffDeleteTitle.replace('{span}', pending.span),
    onYes: () => remove.mutate(pending.id),
  };
  return {
    clock,
    list,
    isEmpty: (rows: readonly unknown[]) => rows.length === 0,
    adding,
    openAdd: () => setAdding(true),
    closeAdd: () => setAdding(false),
    confirmDelete,
    ask: (next: PendingDelete) => {
      remove.reset();
      setPending(next);
    },
    cancel: () => setPending(null),
    remove,
  };
}
