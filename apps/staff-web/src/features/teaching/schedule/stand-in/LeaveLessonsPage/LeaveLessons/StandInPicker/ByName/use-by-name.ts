import { joinTeacherLists, teachersForQuery } from '@ab/client-core';
import type { Teacher } from '@ab/shared';
import { useQueries } from '@tanstack/react-query';
import { type ChangeEvent, useId, useState } from 'react';
import { call } from '@ab/web-kit';
import type { ByNameProps } from './ByName.types';

const personOf = ({ id, display_name_ar, profile_id }: Teacher) => ({
  ...{ id, name: display_name_ar, has_login: profile_id !== null },
});

export function useByName({ row, onPick }: ByNameProps) {
  const all = useQueries({
    queries: row.lesson.students.map(({ id }) => teachersForQuery(call, { id })),
    combine: joinTeacherLists,
  });
  // The teacher of the lesson is the one who is away.
  const names = { ...all, data: all.data?.filter(({ id }) => id !== row.lesson.teacher.id) };
  const [id, setId] = useState('');
  const chosen = names.data?.find((teacher) => teacher.id === id);
  return {
    fieldId: useId(),
    hintId: useId(),
    names,
    id,
    onChange: (event: ChangeEvent<HTMLSelectElement>) => setId(event.target.value),
    use: chosen && (() => onPick(personOf(chosen))),
  };
}
