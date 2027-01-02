import { useStudentForm } from '@ab/client-core';

/**
 * A sticky bar holds only inside the box around it, and a grid gives each child a box of its own.
 * With several students the form is a column instead and its footer no box at all, so the bar that
 * names the open student stays in view along the whole form. The focus scrolls clear of the bar.
 */
export function useFormFrame() {
  return useStudentForm().name !== null
    ? { article: 'flex flex-col **:scroll-mb-56', footer: 'contents' }
    : { article: 'grid', footer: 'grid gap-3 border-t border-rule pt-4' };
}
