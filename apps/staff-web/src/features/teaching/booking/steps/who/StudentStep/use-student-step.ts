import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';
import { studentListQuery } from '@/features/people/students';
import type { StudentStepProps } from './StudentStep.types';

const asPicked = (s: StudentRef): PickedStudent => ({ id: s.id, name: s.name, code: s.code });

export function useStudentStep({ siblings, picked, onPicked, single = false }: StudentStepProps) {
  const [term, setTerm] = useState('');
  // A cached unfiltered list must not show up as «results» before anything was searched.
  const query = useQuery({ ...studentListQuery(term, 1), enabled: term !== '' });
  const isPicked = (id: string) => picked.some((s) => s.id === id);
  return {
    siblings: single ? [] : siblings,
    results: term ? query : { isFetching: false, data: undefined },
    setTerm,
    isPicked,
    toggle: (s: StudentRef) =>
      onPicked(isPicked(s.id) ? picked.filter((p) => p.id !== s.id) : [...picked, asPicked(s)]),
  };
}
