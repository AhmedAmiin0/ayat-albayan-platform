import type { StudentListItemView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { useHolds } from '@ab/mobile-kit';

const openFile = ({ id }: Pick<StudentListItemView, 'id'>) => router.push(`/students/${id}`);

/** A woman for this girl: today's change of teacher, or her file while she has no package. */
export function useWomanChoice() {
  const mayChange = useHolds('students.change_teacher');
  const [girl, setGirl] = useState<StudentListItemView | null>(null);
  const choose = (chosen: StudentListItemView) =>
    chosen.package_remaining === null ? openFile(chosen) : setGirl(chosen);
  const close = () => setGirl(null);
  return {
    girl,
    choose: mayChange ? choose : undefined,
    close,
    openFile: () => {
      close();
      if (girl) openFile(girl);
    },
  };
}
