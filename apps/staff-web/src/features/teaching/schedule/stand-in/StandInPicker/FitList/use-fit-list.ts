import { regularAwayLine, standInTeachersQuery } from '@ab/client-core';
import type { StandInTeachers } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, t } from '@ab/web-kit';
import type { FitListProps } from './FitList.types';

export function useFitList({ row: { lesson } }: FitListProps) {
  const teachers = useQuery(standInTeachersQuery(call, lesson.id));
  return {
    teachers,
    isEmpty: ({ items }: StandInTeachers) => items.length === 0,
    regularAway: regularAwayLine({ lesson, answer: teachers.data, words: t.hr.standIn.change }),
  };
}
