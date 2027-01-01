import type { StudentListItem } from '@ab/shared';
import { usePermissions } from '@ab/web-kit';
import { useRef, useState } from 'react';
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
  const [girl, setGirl] = useState<StudentListItem | null>(null);
  const place = useRef<HTMLDivElement>(null);
  const mayChange = usePermissions().can('students.change_teacher');
  const close = () => setGirl(null);
  const onChoose = (chosen: StudentListItem) =>
    typeof chosen.package_remaining === 'number' ? setGirl(chosen) : onOpen(chosen.id);
  const done = (message: string) => {
    // Her row has left the list with the button that opened the dialog (WCAG 2.4.3).
    place.current?.focus();
    close();
    onDone(message);
  };
  return {
    column: isShowingGirls(view, answer)
      ? { onChoose: mayChange ? onChoose : undefined }
      : undefined,
    dialog: { girl, close, done, openFile: () => girl && onOpen(girl.id) },
    place,
  };
}
