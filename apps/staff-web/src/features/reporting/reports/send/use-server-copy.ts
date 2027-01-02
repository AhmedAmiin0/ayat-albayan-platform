import { isOvertaken, readsAgain, useStudentForm } from '@ab/client-core';
import type { ReportView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { refreshForm } from './use-window-close';

interface Copies {
  own: ReportView;
  server: ReportView;
  /** The last send of this form was refused. */
  refused: boolean;
}

/** With several students: after a refused or lost send the form and the lists are read again. */
export function useReadAgain(): (error: unknown) => void {
  const client = useQueryClient();
  const { name } = useStudentForm();
  return (error) => {
    if (name !== null && readsAgain(error)) void refreshForm(client);
  };
}

/** With several students: `take` puts the server's newer copy into the open form (isOvertaken). */
export function useServerCopy(copies: Copies, take: (view: ReportView) => void): void {
  const { name } = useStudentForm();
  if (name !== null && isOvertaken(copies)) take(copies.server);
}
