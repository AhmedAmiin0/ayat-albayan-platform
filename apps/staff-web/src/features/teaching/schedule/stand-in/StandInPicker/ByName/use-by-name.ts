import { joinTeacherLists, standInTeachersQuery, teachersForQuery } from '@ab/client-core';
import { useQueries, useQuery } from '@tanstack/react-query';
import { type ChangeEvent, useId, useState } from 'react';
import { call } from '@ab/web-kit';
import type { ByNameProps } from './ByName.types';

/** Who holds the lesson now, and the one it belongs to while the leave still covers its hour. */
function useAwayIds({ lesson }: ByNameProps['row']): string[] {
  const { data } = useQuery(standInTeachersQuery(call, lesson.id));
  const regular = data?.regular_on_leave === true ? lesson.regular_teacher?.id : undefined;
  return [lesson.teacher.id, ...(regular === undefined ? [] : [regular])];
}

export function useByName({ row, onPick }: ByNameProps) {
  const all = useQueries({
    queries: row.lesson.students.map(({ id }) => teachersForQuery(call, { id })),
    combine: joinTeacherLists,
  });
  const away = useAwayIds(row);
  const names = { ...all, data: all.data?.filter(({ id }) => !away.includes(id)) };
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
