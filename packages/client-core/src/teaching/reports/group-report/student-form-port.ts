import { createContext, use, useEffect, useEffectEvent } from 'react';
import { formPhase } from './form-phase';
import type { FormSends, StudentFormPort } from './group-report.types';

const ALONE: StudentFormPort = { name: null, sent: () => undefined, tell: () => undefined };

/** Given by the row of students around each form; a form outside it has no listener. */
export const StudentFormContext = createContext<StudentFormPort>(ALONE);

/** Whose form this is when several are open, and what it calls once the server has its report. */
export const useStudentForm = (): StudentFormPort => use(StudentFormContext);

/** Tells the row what this form is busy with, each time that changes. */
export function useTellPhase(studentId: string, form: FormSends): void {
  const phase = formPhase(form);
  const { tell } = useStudentForm();
  const say = useEffectEvent(tell);
  useEffect(() => say(studentId, phase), [studentId, phase]);
}
