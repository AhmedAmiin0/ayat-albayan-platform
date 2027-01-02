import type { RouteKeyInput } from '@ab/core';
import { standInRoutes, type touchedLessonsRoute } from '@ab/shared';
import { pathKey } from '../../../../core/keys';

/** Both apps key a teacher's days off by the teacher's own path, so what they touch sits there. */
const timeOffKey = (teacherId: string): readonly unknown[] =>
  pathKey(`/teachers/${teacherId}/time-off`);

export const touchedLessonsKey = ({
  id,
  ...span
}: RouteKeyInput<typeof touchedLessonsRoute>): unknown[] => [...timeOffKey(id), 'touched', span];

/** What a write to a teacher's days off makes stale, besides the app's own lesson reads. */
export const timeOffStaleKeys = (teacherId: string): (readonly unknown[])[] => [
  timeOffKey(teacherId),
  standInRoutes.leaves.key.all,
];
