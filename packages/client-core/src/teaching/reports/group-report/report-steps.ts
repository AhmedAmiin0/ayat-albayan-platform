import type { FormPhase, Leaving, ReportStep, StepEntry, ReportStepState, Told } from './group-report.types';

const FIRST: Partial<Record<FormPhase, ReportStepState>> = { sending: 'sending', failed: 'failed' };
const AGAIN: Partial<Record<FormPhase, ReportStepState>> = {
  edited: 'edited',
  resending: 'sending',
  editFailed: 'failed',
};

/** A report the server has says nothing more of its first send, whatever the form still shows. */
function stateOf(sent: boolean, phase: FormPhase | undefined): ReportStepState {
  const said = phase && (sent ? AGAIN : FIRST)[phase];
  return said ?? (sent ? 'sent' : 'missing');
}

/** The name, and the code where another student of the lesson has the same one. */
function nameOf({ student }: StepEntry, entries: readonly StepEntry[]): string {
  const same = entries.filter((e) => e.student.name === student.name);
  return same.length > 1 ? `${student.name} (${student.code})` : student.name;
}

export const reportSteps = (entries: readonly StepEntry[], told: Told): ReportStep[] =>
  entries.map((entry) => {
    const { id } = entry.student;
    const sent = entry.report.status === 'submitted' || told.justSent.has(id);
    return { id, name: nameOf(entry, entries), sent, state: stateOf(sent, told.phases.get(id)) };
  });

export const missingSteps = (steps: readonly ReportStep[]): ReportStep[] =>
  steps.filter((s) => !s.sent && s.state !== 'sending');

/** The pressed student, else the first one missing, else the first one. */
export const firstStep = (
  steps: readonly ReportStep[],
  asked: string | undefined,
): ReportStep | undefined =>
  steps.find((s) => s.id === asked) ?? missingSteps(steps)[0] ?? steps[0];

/** The next one missing after this student in the row, then from the top of the row. */
export function nextMissing(steps: readonly ReportStep[], after: string): ReportStep | undefined {
  const at = steps.findIndex((s) => s.id === after) + 1;
  return missingSteps([...steps.slice(at), ...steps.slice(0, at)]).find((s) => s.id !== after);
}

const isFailed = (s: ReportStep): boolean => s.state === 'failed';

/**
 * Before any send nobody is forgotten, as in a lesson with one student; from the first one on,
 * also while it is still on its way, everybody missing is. A send that failed always counts, and a
 * correction until the server has it: its text lives in the open form alone.
 */
export function leavingSteps(steps: readonly ReportStep[]): Leaving {
  const missing = missingSteps(steps);
  const started = missing.length < steps.length;
  return {
    missing: started ? missing : missing.filter(isFailed),
    edited: steps.filter((s) => s.sent && s.state !== 'sent'),
  };
}
