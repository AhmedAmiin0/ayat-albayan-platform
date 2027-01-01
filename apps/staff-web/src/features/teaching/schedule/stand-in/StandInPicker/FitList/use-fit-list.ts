import { standInTeachersQuery } from '@ab/client-core';
import type { StandInTeachers } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import type { FitListProps } from './FitList.types';

export const useFitList = ({ row }: FitListProps) => ({
  teachers: useQuery(standInTeachersQuery(call, row.lesson.id)),
  isEmpty: ({ items }: StandInTeachers) => items.length === 0,
});
