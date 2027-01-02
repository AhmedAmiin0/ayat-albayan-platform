import type { Program } from '@ab/catalog';
import { draftBody, type FormValues, type ReportView } from '@ab/shared';
import { reportEntryValues } from '../entry-values';
import type { ReportFormMode } from '../form-mode';
import { unsentEdit } from './form-phase';
import { sendPhase } from './send-outcome';
import { useTellPhase } from './student-form-port';

interface EntryPhase {
  report: ReportView;
  studentProgram: Program;
  values: FormValues;
  submit: { isPending: boolean; error: unknown };
  mode: { mode: ReportFormMode; locked: boolean };
}

/** Tells the row of students what a form of the first version is busy with. */
export function useEntryPhase(form: EntryPhase): void {
  const { report, studentProgram, values, submit, mode } = form;
  const kept = draftBody(reportEntryValues(report, studentProgram));
  useTellPhase(report.student_id, {
    sent: report.status === 'submitted',
    ...sendPhase(submit, mode.locked),
    unsaved: unsentEdit(mode.mode === 'editing', draftBody(values), kept),
  });
}
