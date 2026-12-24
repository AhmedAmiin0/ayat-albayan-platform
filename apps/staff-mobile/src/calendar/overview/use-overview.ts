import { lessonListCalls } from '@ab/client-core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';

const lists = lessonListCalls(call);

/**
 * GET /lessons/overview?from&to (admin, ≤ 31 days): one Riyadh week of every teacher and lesson.
 * Key ['lessons', 'overview', { from, to }]: a lesson's confirm / cancel / reschedule patches and
 * refetches it with everything under ['lessons'], and the persisted cache keeps the last week for
 * an offline start (R-MOB-03). Moving between the week's days reads the same entry; another week
 * keeps the last one on screen until it answers.
 */
export function useOverview(window: { from: string; to: string }, enabled = true) {
  return useQuery({
    queryKey: [...pathKey('/lessons/overview'), window],
    queryFn: () => lists.overview(window),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/**
 * GET /lessons/month?from&to (admin, ≤ 42 days): the month grid in whole weeks with only what a
 * day cell draws. Under ['lessons'], so a lesson change and the Realtime invalidation refresh it.
 */
export function useMonthLessons(window: { from: string; to: string }, enabled = true) {
  return useQuery({
    queryKey: [...pathKey('/lessons/month'), window],
    queryFn: () => lists.month(window),
    placeholderData: keepPreviousData,
    enabled,
  });
}
