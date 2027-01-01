import { stillListed, teachersForQuery } from '@ab/client-core';
import { call } from '@ab/web-kit';
import { useQueryClient } from '@tanstack/react-query';
import type { CreateStudentValues } from './create-student';

/** Sends what the teacher field shows: a pick the child's own list left out is not sent. */
export function useListedTeacher() {
  const client = useQueryClient();
  return ({ teacher_id, gender }: Pick<CreateStudentValues, 'teacher_id' | 'gender'>) => {
    const { queryKey } = teachersForQuery(call, { gender });
    return stillListed(teacher_id, client.getQueryData<{ id: string }[]>(queryKey));
  };
}
