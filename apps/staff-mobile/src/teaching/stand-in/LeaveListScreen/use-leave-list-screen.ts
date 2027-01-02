import { leavesWithLessonsQuery } from '@ab/client-core';
import type { LeaveWithLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { call, t, usePullRefresh, type ViewerClock } from '@ab/mobile-kit';
import { useViewerClock, whenIn } from '@/core/lib/clock';
import { readStateOf } from '@/core/lib/query/read-state';
import { backWithin } from '@/core/nav/back-within';
import { leaveLeft } from '@/teaching/stand-in/leave-words';
import { useLeaveLessonsOn } from '@/teaching/stand-in/use-leave-lessons-on';
import type { LeaveListView, LeaveRow } from './LeaveListScreen.types';

const M = t.hr.phone.lessons;

const rowOf = (leave: LeaveWithLessons, { tz, cycle }: ViewerClock): LeaveRow => ({
  id: leave.time_off_id,
  title: M.leaveOf.replace('{teacher}', leave.teacher.name),
  left: leaveLeft(leave.left),
  next: M.next.replace('{when}', whenIn(new Date(leave.next), tz, cycle)),
  open: () => router.push(`/more/leave-lessons/${leave.time_off_id}`),
});

export function useLeaveListScreen(): LeaveListView {
  const on = useLeaveLessonsOn();
  const viewer = useViewerClock();
  const query = useQuery({ ...leavesWithLessonsQuery(call), enabled: on });
  const state = readStateOf(on, query);
  const leaves = state === null && query.data ? query.data.leaves : [];
  return {
    state,
    rows: leaves.map((leave) => rowOf(leave, viewer)),
    pull: usePullRefresh(query.refetch),
    retry: () => void query.refetch(),
    back: () => backWithin('/more'),
  };
}
