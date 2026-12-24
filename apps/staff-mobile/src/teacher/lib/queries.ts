import { myPayoutRoutes } from '@ab/shared';
import { routePath } from '@ab/core';
import {
  availabilityCalls,
  myPayoutCalls,
  reportHistoryCalls,
  TEACHER_REFRESH_MS,
  teacherLessonCalls,
} from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ApiError, pathKey, call } from '@ab/mobile-kit';

// The signed-in teacher's own reads (R-TCH-03, R-TCH-04). Every route is scoped by the session on
// the API (no teacher id to tamper with); the persisted cache keeps them for an offline start.

const ME = '/teachers/me';
const history = reportHistoryCalls(call);
const lessons = teacherLessonCalls(call);
const availability = availabilityCalls(call);

/** GET /teachers/me: name, tz, link, students. 404 `teacher_not_linked` without a teachers row. */
export function useTeacherMe(enabled = true) {
  return useQuery({ queryKey: pathKey(ME), queryFn: () => lessons.me(), enabled });
}

export function isNotLinked(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/** `live`: the screen is in front (useScreenFocused), so it re-reads every 30 s (docs/48). */
const pollWhen = (live: boolean) => (live ? TEACHER_REFRESH_MS : false);

/**
 * At most 42 days (a month grid's whole weeks), every status; keyed under ['lessons'] so lesson
 * changes refetch it.
 */
export function useMyLessons(window: { from: string; to: string }, live = false, keep = false) {
  return useQuery({
    queryKey: [...pathKey('/lessons'), 'mine', window],
    queryFn: () => lessons.lessons(window),
    refetchInterval: pollWhen(live),
    // keep: the schedule shows the last period while the next one loads.
    placeholderData: keep ? keepPreviousData : undefined,
  });
}

/** GET /teachers/me/pending-reports: started lessons still missing a sent report, oldest first. */
export function usePendingReports(live = false) {
  return useQuery({
    queryKey: [...pathKey('/reports'), 'pending'],
    queryFn: () => history.pending(),
    refetchInterval: pollWhen(live),
  });
}

/** GET /teachers/me/payouts: my months, newest first (R-TCH-04). */
export function useMyPayouts() {
  return useQuery({
    queryKey: pathKey(routePath(myPayoutRoutes.mine)),
    queryFn: myPayoutCalls(call).list,
  });
}

/** GET /teachers/:id/availability for me (OwnTeacherGuard), once /teachers/me gave my id. */
export function useMyAvailability(id: string | undefined) {
  const teacherId = id ?? '';
  return useQuery({
    queryKey: pathKey(`/teachers/${teacherId}/availability`),
    queryFn: () => availability.grid(teacherId),
    enabled: teacherId !== '',
  });
}
