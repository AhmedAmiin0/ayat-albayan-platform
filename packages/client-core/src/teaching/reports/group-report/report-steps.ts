import type {
  FormPhase,
  Leaving,
  ReportStep,
  ReportStepState,
  StepEntry,
  FormText,
  Told,
} from './group-report.types';

const FIRST: Partial<Record<FormPhase, ReportStepState>> = {
  sending: 'sending',
  failed: 'failed',
  failedUnsaved: 'failed',
};
/** Words a first send did not bring are a correction once the server has the report. */
const AGAIN: Partial<Record<FormPhase, ReportStepState>> = {
  failedUnsaved: 'edited',
  refused: 'edited',
  unsaved: 'edited',
  edited: 'edited',
  resending: 'sending',
  editFailed: 'failed',
  editRefused: 'edited',
};
const TEXT: Partial<Record<FormPhase, FormText>> = {
  failed: 'unsent',
  failedUnsaved: 'unsaved',
  refused: 'refused',
  unsaved: 'unsaved',
  edited: 'unsaved',
  resending: 'unsaved',
  editFailed: 'unsaved',
  editRefused: 'refused',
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
    const phase = told.phases.get(id);
    const text = phase && TEXT[phase];
    return { id, name: nameOf(entry, entries), sent, state: stateOf(sent, phase), text };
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

const holdsText = (s: ReportStep): boolean => s.text !== undefined;
const isLost = (s: ReportStep): boolean => holdsText(s) && s.text !== 'unsent';

/**
 * Before any send nobody is forgotten, as in a lesson with one student; from the first one on,
 * also while it is still on its way, everybody missing is. Words a form still holds always count,
 * and a correction until the server has it.
 */
export function leavingSteps(steps: readonly ReportStep[]): Leaving {
  const missing = missingSteps(steps);
  const started = missing.length < steps.length;
  return {
    missing: started ? missing : missing.filter(holdsText),
    edited: steps.filter((s) => s.sent && s.state !== 'sent'),
    lost: steps.filter(isLost),
  };
}
