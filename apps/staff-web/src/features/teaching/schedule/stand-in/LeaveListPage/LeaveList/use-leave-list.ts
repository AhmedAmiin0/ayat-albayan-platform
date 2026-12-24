import { leavesWithLessonsQuery } from '@ab/client-core';
import type { LeavesWithLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, useClock, useViewerTz } from '@ab/web-kit';

export const useLeaveList = () => ({
  list: useQuery(leavesWithLessonsQuery(call)),
  clock: { ...useClock(), tz: useViewerTz() },
  isEmpty: ({ leaves }: LeavesWithLessons) => leaves.length === 0,
});
