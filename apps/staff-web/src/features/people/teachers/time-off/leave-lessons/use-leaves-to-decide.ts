import { leavesWithLessonsQuery } from '@ab/client-core';
import type { LeavesWithLessons } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { useMayDecide } from './use-may-decide';

/** The leaves with open lessons; nothing is asked where nobody may decide or the part is off. */
export function useLeavesToDecide(): LeavesWithLessons | undefined {
  const enabled = useMayDecide();
  const { data } = useQuery({ ...leavesWithLessonsQuery(call), enabled });
  return enabled ? data : undefined;
}
