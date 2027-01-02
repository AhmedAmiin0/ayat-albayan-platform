import type { Program } from '@ab/catalog';
import { draftBody, reportDraftSchema, type FormValues, type ReportView } from '@ab/shared';
import { reportEntryValues } from '../entry-values';
import { unsentEdit } from './form-phase';
import { sameBody, type HeldForm, type HeldState } from './held-text';
import { useHeldText } from './use-held-text';

interface EntryPhase extends Pick<
  HeldForm,
  'report' | 'submit' | 'mode' | 'draft' | 'showsClosed'
> {
  /** The copy read last; the form's own one while nothing was read since. */
  read?: ReportView;
  studentProgram: Program;
  values: FormValues;
}

/** Tells the row of students what a form of the first version is busy with. */
export function useEntryPhase({ studentProgram, values, ...form }: EntryPhase): HeldState {
  const { report, read = report } = form;
  const typed = draftBody(values);
  const bodyOf = (copy: ReportView) => draftBody(reportEntryValues(copy, studentProgram));
  return useHeldText({
    ...form,
    read,
    same: () => sameBody(reportDraftSchema, typed, bodyOf(read)),
    edited: unsentEdit(true, typed, bodyOf(report)),
  });
}
