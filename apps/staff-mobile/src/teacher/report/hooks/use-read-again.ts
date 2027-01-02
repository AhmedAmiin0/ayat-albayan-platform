import { readsAgain, useStudentForm } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { refreshAfterSubmit } from './api';

/**
 * With several students: after a refused or lost send the form and the lists are read again, so the
 * page shows what the server has. A newer version reseeds the card (ReportFormScreen's key).
 */
export function useReadAgain(): (error: unknown) => void {
  const client = useQueryClient();
  const { name } = useStudentForm();
  return (error) => {
    if (name !== null && readsAgain(error)) void refreshAfterSubmit(client);
  };
}
