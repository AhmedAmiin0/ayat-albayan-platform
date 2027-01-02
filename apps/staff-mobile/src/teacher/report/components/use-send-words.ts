import { useStudentForm } from '@ab/client-core';
import { t } from '@ab/mobile-kit';

interface SendWords {
  /** The words in a lesson with one student. */
  label: string;
  /** The report was sent before: the button saves a correction of it. */
  again: boolean;
}

/**
 * The send button's words, with the student's name among several. The footer works them out: a
 * ButtonRow measures the label its buttons are given.
 */
export function useSendWords({ label, again }: SendWords): string {
  const { name } = useStudentForm();
  const named = again ? t.reports.group.resend : t.reports.group.send;
  return name === null ? label : named.replace('{name}', name);
}
