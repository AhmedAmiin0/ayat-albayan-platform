import type { StudentListItem } from '@ab/shared';
import { usePermissions } from '@ab/web-kit';
import { useState } from 'react';
import type { StudentsSearch } from '@/features/people/students/list/search';
import { isShowingGirls } from './girls';
import type { GirlsOnPage, ListAnswer } from './girls.types';

interface GirlsOptions {
  view: StudentsSearch;
  answer: ListAnswer;
  onOpen: (studentId: string) => void;
  onDone: (message: string) => void;
}

/** Her act opens the change of teacher, or her file when there is no package to move. */
export function useGirls({ view, answer, onOpen, onDone }: GirlsOptions): GirlsOnPage {
  const [studentId, setStudentId] = useState<string | null>(null);
  const mayChange = usePermissions().can('students.change_teacher');
  const close = () => setStudentId(null);
  const onChoose = ({ id, package_remaining }: StudentListItem) =>
    typeof package_remaining === 'number' ? setStudentId(id) : onOpen(id);
  const done = (message: string) => {
    close();
    onDone(message);
  };
  return {
    column: isShowingGirls(view, answer)
      ? { onChoose: mayChange ? onChoose : undefined }
      : undefined,
    dialog: { studentId, close, done },
  };
}
