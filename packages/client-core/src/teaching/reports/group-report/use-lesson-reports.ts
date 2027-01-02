import type { LessonReports, StudentStepsInput } from './group-report.types';
import { stepLines } from './step-lines';
import type { StepText } from './step-text.types';
import { useStudentSteps } from './use-student-steps';

/** The forms of one lesson: with one student there is no row, no line and no name on the form. */
export function useLessonReports(input: StudentStepsInput, text: StepText): LessonReports {
  const steps = useStudentSteps(input);
  const many = input.entries.length > 1;
  return {
    steps,
    open: many ? steps.current : undefined,
    lines: many ? stepLines(steps, text) : null,
    portOf: ({ student }) => ({
      name: many ? student.name : null,
      sent: steps.sent,
      tell: steps.tell,
    }),
  };
}
