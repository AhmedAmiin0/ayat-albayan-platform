import type { ReportStep, StepEntry } from './group-report.types';

/** `justSent`: the students whose send was answered before the form is read again. */
export const reportSteps = (
  entries: readonly StepEntry[],
  justSent: ReadonlySet<string>,
): ReportStep[] =>
  entries.map(({ student, report }) => ({
    id: student.id,
    name: student.name,
    sent: report.status === 'submitted' || justSent.has(student.id),
  }));

export const missingSteps = (steps: readonly ReportStep[]): ReportStep[] =>
  steps.filter((s) => !s.sent);

/** The pressed student, else the first one missing, else the first one. */
export const firstStep = (
  steps: readonly ReportStep[],
  asked: string | undefined,
): ReportStep | undefined =>
  steps.find((s) => s.id === asked) ?? missingSteps(steps)[0] ?? steps[0];

/** The next one missing after this student in the row, then from the top of the row. */
export function nextMissing(steps: readonly ReportStep[], after: string): ReportStep | undefined {
  const at = steps.findIndex((s) => s.id === after) + 1;
  return missingSteps([...steps.slice(at), ...steps.slice(0, at)])[0];
}
