import { leavesWithLessonsQuery } from '@ab/client-core';
import type { LeavesWithLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, useClock, useViewerTz } from '@ab/web-kit';
import { usePartOff } from '@/features/teaching/schedule/stand-in/use-part-off';

export function useLeaveList() {
  const list = useQuery(leavesWithLessonsQuery(call));
  usePartOff(list.error);
  return {
    list,
    clock: { ...useClock(), tz: useViewerTz() },
    isEmpty: ({ leaves }: LeavesWithLessons) => leaves.length === 0,
  };
}
