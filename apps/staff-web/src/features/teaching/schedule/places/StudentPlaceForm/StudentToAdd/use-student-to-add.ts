import type { StudentListItemView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { studentListQuery } from '@/features/people/students';
import type { StudentToAddProps } from './StudentToAdd.types';

/** The booking's own search; nothing is read before something is typed. */
export function useStudentToAdd({ onLesson, onPick }: StudentToAddProps) {
  const [term, setTerm] = useState('');
  const isAsked = term !== '';
  const found = useQuery({ ...studentListQuery(term, 1), enabled: isAsked });
  // A cached unfiltered list is no result of a search.
  const rows = isAsked ? (found.data?.items ?? []) : [];
  const isOn = (row: StudentListItemView) => onLesson.some((s) => s.id === row.id);
  return {
    setTerm,
    rows: rows.filter((row) => !isOn(row)),
    onIt: rows.filter(isOn),
    isLoading: found.isFetching,
    isFailed: found.isError,
    isEmpty: isAsked && found.isSuccess && rows.length === 0,
    pick: ({ id, name, code }: StudentListItemView) => onPick({ id, name, code }),
  };
}
