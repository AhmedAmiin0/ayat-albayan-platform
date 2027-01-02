import { useStudentForm } from '@ab/client-core';
import { t } from '@ab/web-kit';
import type { StudentBarProps } from './StudentBar.types';

type Extras = Pick<StudentBarProps, 'draft' | 'hint'>;

interface StudentBarView {
  /** «Report for …» in a lesson with several students; null for one. */
  title: string | null;
  inBar: Extras;
  under: Extras;
}

export function useStudentBar(extras: Extras): StudentBarView {
  const { name } = useStudentForm();
  return name === null
    ? { title: null, inBar: extras, under: {} }
    : { title: t.reports.entryFor.replace('{name}', name), inBar: {}, under: extras };
}
