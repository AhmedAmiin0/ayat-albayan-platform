import type { SalesScheduleDay, SalesSubscriptionKind } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { salesAcademyDayCalls, salesAcademyListCalls, salesPortalCalls } from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listKey, pathKey, call } from '@ab/mobile-kit';
import { salesKeys } from '@/core/lib/keys';
import { usePagedPages } from '@/core/lib/query/use-paged-pages';

// The salesperson's pages (docs/16, web parity with apps/staff-web/src/features/sales): read-only,
// no money.

/** The running lessons are re-read every minute: one ends, another starts (same as the web). */
const LIVE_REFRESH_MS = 60_000;
const ALL_STUDENTS_PAGE_SIZE = 25;

const salesPortal = salesPortalCalls(call);
const academyDay = salesAcademyDayCalls(call);
const academyLists = salesAcademyListCalls(call);

/** GET /sales/subscriptions?kind= — my pending or my confirmed subscriptions, one list per kind. */
export const useSalesSubscriptions = (kind: SalesSubscriptionKind) =>
  useQuery({
    queryKey: salesKeys.subscriptions(kind),
    queryFn: () => salesPortal.subscriptions(kind),
  });

/** GET /sales/subscriptions/:id/history: my confirmed subscription and its student's history. */
export const useSubscriptionHistory = (id: string) =>
  useQuery({
    queryKey: pathKey(`/sales/subscriptions/${id}/history`),
    queryFn: () => academyLists.history(id),
    enabled: id !== '',
  });

/** GET /sales/students/all — every student, a page more as the list scrolls. */
export const useAllStudents = (search: string) =>
  usePagedPages({
    queryKey: listKey('/sales/students/all', { search }),
    loadPage: (page) =>
      academyLists.students({
        page,
        pageSize: ALL_STUDENTS_PAGE_SIZE,
        search: search || undefined,
      }),
  });

/** GET /sales/teachers — every active teacher with the students they teach. */
export const useSalesTeachers = () =>
  useQuery({
    queryKey: pathKey('/sales/teachers'),
    queryFn: () => academyLists.teachers(),
  });

/** GET /sales/live — the lessons running now across the academy. */
export const useSalesLive = () =>
  useQuery({
    queryKey: pathKey('/sales/live'),
    queryFn: () => academyDay.live(),
    refetchInterval: LIVE_REFRESH_MS,
  });

/** GET /sales/schedule?date&teacherId: one Riyadh day of the academy, re-read each minute. */
const salesScheduleQuery = (date: string, teacherId: string) => ({
  queryKey: salesKeys.schedule(date, teacherId),
  queryFn: () => academyDay.day({ date, teacherId: teacherId || undefined }),
  refetchInterval: LIVE_REFRESH_MS,
});

/** Enabled only while the day is shown: the week and the month never poll it. */
export const useSalesSchedule = (day: { date: string; teacherId: string }, enabled: boolean) =>
  useQuery({ ...salesScheduleQuery(day.date, day.teacherId), enabled });

/**
 * GET /sales/schedule/range?from&to[&teacherId]: the week or month grid in the viewer's days.
 * Read once (a lesson change refreshes it with the day's key); the last period stays on screen
 * while the next one loads.
 */
export const useSalesRange = (
  window: { from: string; to: string },
  teacherId: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: salesKeys.scheduleRange(window, teacherId),
    queryFn: () => academyDay.range({ ...window, teacherId: teacherId || undefined }),
    placeholderData: keepPreviousData,
    enabled,
  });

const lessonsOf = (day: SalesScheduleDay) => day.lessons;

/** Reuses the schedule query on the Riyadh day of `now` for every teacher (one cache). */
// academy day (docs/34 b): GET /sales/schedule `?date` is a Riyadh day.
export const useSalesDay = (now: Date) =>
  useQuery({ ...salesScheduleQuery(riyadhToday(now), ''), select: lessonsOf });
