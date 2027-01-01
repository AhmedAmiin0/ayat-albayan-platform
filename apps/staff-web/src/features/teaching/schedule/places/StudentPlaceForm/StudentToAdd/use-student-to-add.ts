import type { StudentListItemView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t, useFocusOnChange } from '@ab/web-kit';
import { studentListQuery } from '@/features/people/students';
import type { StudentToAddProps } from './StudentToAdd.types';

const stepLabel = (student: StudentToAddProps['student']): string =>
  student?.name ?? t.lessons.place.pick;

/**
 * The booking's own search; nothing is read before something is typed. Focus follows the step: to
 * the chosen student, and back to the search.
 */
export function useStudentToAdd({ student, onLesson, onPick }: StudentToAddProps) {
  const [term, setTerm] = useState('');
  const step = useRef<HTMLDivElement>(null);
  useFocusOnChange(step, student === null);
  const isAsked = term !== '';
  const found = useQuery({ ...studentListQuery(term, 1), enabled: isAsked });
  // A cached unfiltered list is no result of a search.
  const rows = isAsked ? (found.data?.items ?? []) : [];
  const isOn = (row: StudentListItemView) => onLesson.some((s) => s.id === row.id);
  return {
    step,
    label: stepLabel(student),
    /** What the live box searched last: emptied, it searches nothing, and the old rows go. */
    term,
    setTerm,
    rows: rows.filter((row) => !isOn(row)),
    onIt: rows.filter(isOn),
    isLoading: found.isFetching,
    isFailed: found.isError,
    isEmpty: isAsked && found.isSuccess && rows.length === 0,
    pick: ({ id, name, code }: StudentListItemView) => onPick({ id, name, code }),
    clear: () => {
      setTerm('');
      onPick(null);
    },
  };
}
