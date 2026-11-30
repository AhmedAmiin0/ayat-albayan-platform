import { lessonListCalls } from '@ab/client-core';
import { RIYADH_TZ } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { apiFetch, apiSend, pathKey } from '@ab/mobile-kit';
import { localDate } from '@/core/lib/time/local-date';

const lists = lessonListCalls({ apiFetch, apiSend });

/**
 * GET /lessons/day for today in Riyadh (docs/10 route 2), every teacher. Academy day (docs/34 b):
 * the same day as the schedule's `date` param; times inside read in the viewer's zone. Key
 * ['lessons', 'day', { date, tz }], so the lesson actions' optimistic patch and refetch reach it,
 * and the app's persisted cache keeps it for an offline start (R-MOB-03). The date is taken from
 * `now`, so the screen moves to the new day at midnight.
 */
export function useDayLessons(now: Date) {
  const params = { date: localDate(now, RIYADH_TZ), tz: RIYADH_TZ };
  return useQuery({
    queryKey: [...pathKey('/lessons/day'), params],
    queryFn: () => lists.day(params),
  });
}
