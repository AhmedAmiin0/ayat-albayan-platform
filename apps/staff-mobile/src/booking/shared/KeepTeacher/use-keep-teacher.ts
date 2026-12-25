import { useProgramLists } from '@/booking/shared/queries';
import { asksAnybody, keepState } from './keep-state';
import type { KeepTeacherProps } from './KeepTeacher.types';

const NOBODY = { id: '', name: '' };

export function useKeepTeacher({
  studentId,
  teacher,
}: Pick<KeepTeacherProps, 'studentId' | 'teacher'>) {
  const { id, name } = teacher ?? NOBODY;
  const hers = useProgramLists(id ? [{ id: studentId }] : []);
  const anybody = useProgramLists(asksAnybody(hers, id) ? [{}] : []);
  const lists = [...hers, ...anybody];
  return {
    state: id ? keepState({ teacherId: id, hers, anybody }) : 'none',
    name,
    retry: () => lists.filter((list) => list.isError).forEach((list) => void list.refetch()),
  };
}
