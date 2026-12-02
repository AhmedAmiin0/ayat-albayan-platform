import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  assignAssistant,
  assistantsQuery,
  removeAssistant,
  studentAssistantsQuery,
} from '@ab/web-kit';

export function useAssistantsManager(studentId: string) {
  const queryClient = useQueryClient();
  const mine = useQuery(studentAssistantsQuery(studentId));
  const all = useQuery(assistantsQuery);
  const [pick, setPick] = useState('');
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: studentAssistantsQuery(studentId).queryKey });
  const add = useMutation({
    mutationFn: assignAssistant,
    onSuccess: () => {
      setPick('');
      return refresh();
    },
  });
  const remove = useMutation({ mutationFn: removeAssistant, onSuccess: refresh });
  const assigned = new Set((mine.data ?? []).map((a) => a.profile_id));
  return {
    pick,
    setPick,
    list: mine.data ?? [],
    empty: mine.data?.length === 0,
    free: (all.data ?? []).filter((a) => !assigned.has(a.profile_id)),
    allLoaded: all.isSuccess,
    failed: [mine, all, add, remove].some((q) => q.isError),
    adding: add.isPending,
    removing: remove.isPending,
    addPicked: () => add.mutate({ studentId, profileId: pick }),
    removeOne: (profileId: string) => remove.mutate({ studentId, profileId }),
  };
}
