import { useStudentForm } from '@ab/client-core';
import { t } from '@ab/web-kit';

/** «Report for …» in a lesson with several students; null for one. */
export function useStudentBar(): string | null {
  const { name } = useStudentForm();
  return name && t.reports.entryFor.replace('{name}', name);
}
