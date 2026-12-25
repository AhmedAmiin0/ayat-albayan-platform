import { useQuery } from '@tanstack/react-query';
import { type ChangeEvent, useId, useState } from 'react';
import { teacherOptionsQuery } from '@/features/people/students';
import type { ByNameProps } from './ByName.types';

export function useByName({ row, onPick }: ByNameProps) {
  // The teacher of the lesson is the one who is away.
  const names = useQuery({
    ...teacherOptionsQuery,
    select: (all) => all.filter(({ id }) => id !== row.lesson.teacher.id),
  });
  const [id, setId] = useState('');
  const chosen = names.data?.find((teacher) => teacher.id === id);
  return {
    fieldId: useId(),
    hintId: useId(),
    names,
    id,
    onChange: (event: ChangeEvent<HTMLSelectElement>) => setId(event.target.value),
    use: chosen && (() => onPick({ id: chosen.id, name: chosen.display_name_ar })),
  };
}
