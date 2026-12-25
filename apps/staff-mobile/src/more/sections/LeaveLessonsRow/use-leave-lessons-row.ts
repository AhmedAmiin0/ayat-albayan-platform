import { leavesWithLessonsQuery } from '@ab/client-core';
import { counted } from '@ab/core';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';
import type { LeaveLessonsRowView } from './LeaveLessonsRow.types';

const M = t.hr.phone.lessons;

const labelOf = (left: number): string =>
  left === 0 ? M.title : `${M.title}${t.common.listSeparator}${counted(M.left, left)}`;

/** No number before the answer, after a failure, or when nothing waits. */
export function useLeaveLessonsRow(): LeaveLessonsRowView {
  const left = useQuery(leavesWithLessonsQuery(call)).data?.left ?? 0;
  return { left, label: labelOf(left) };
}
