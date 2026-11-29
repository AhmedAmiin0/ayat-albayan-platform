import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { LESSONS_KEY } from '@/features/teaching/schedule/api';

/** Refetches the lessons once the done view closes, so a moved lesson stays readable until then. */
export function useRefreshLessonsOnClose(): void {
  const queryClient = useQueryClient();
  useEffect(
    () => () => {
      void queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
    },
    [queryClient],
  );
}
