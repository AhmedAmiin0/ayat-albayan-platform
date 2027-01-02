import {
  reportEntryValues,
  sendChecked,
  useDraftSave,
  unsentEdit,
  useStudentForm,
  useTellPhase,
  withServerWindow,
  type SaveState,
} from '@ab/client-core';
import {
  draftBody,
  reportDraftSchema,
  submitBody,
  submitProblem,
  type FormValues,
  type ReportAttachmentView,
  type ReportView,
  type Rubric,
} from '@ab/shared';
import type { Grade, Program } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type Dispatch, type SetStateAction } from 'react';
import {
  dropStoredDraft,
  useDraftPorts,
  useKeptEdit,
  useStoredDraft,
  viewWithDraft,
} from '@/teacher/report/drafts';
import { refreshAfterSubmit, saveDraft, submitReport } from '@/teacher/report/hooks/api';
import { useFormMode } from '@/teacher/report/hooks/use-form-mode';

/** The program is the report's own, else the student's prefill. */
const entryValuesOf = reportEntryValues;

interface Restore {
  report: ReportView;
  studentProgram: Program;
  values: FormValues;
  /** Edit is open on a sent report. */
  editing: boolean;
}

/**
 * The body this phone kept goes back into the form: a draft's on open, a sent report's
 * corrections when edit is opened again (kept meanwhile, as they are saved only when sent).
 */
function useRestoredDraft(input: Restore, setValues: Dispatch<SetStateAction<FormValues>>): void {
  const { report, studentProgram, editing } = input;
  const body = JSON.stringify(draftBody(input.values));
  useStoredDraft({
    id: report.id,
    enabled: report.status === 'draft' || editing,
    schema: reportDraftSchema,
    body,
    restore: (draft) => setValues(entryValuesOf(viewWithDraft(report, draft), studentProgram)),
  });
  useKeptEdit({ id: report.id, enabled: editing, body });
}

/** Debounced draft save of the whole v1 form while it is a draft (R-REP-02). */
function useEntryDraft(report: ReportView, values: FormValues, sending: boolean): SaveState {
  const { id } = report;
  return useDraftSave({
    id,
    body: draftBody(values),
    enabled: report.status === 'draft' && !sending,
    save: (body) => saveDraft(id, body),
    ports: useDraftPorts(),
  }).state;
}

interface EntryPhase {
  report: ReportView;
  studentProgram: Program;
  values: FormValues;
  submit: { isPending: boolean; isError: boolean };
  mode: Pick<ReturnType<typeof useFormMode>, 'mode' | 'locked'>;
}

/** Tells the row of students what this form is busy with. */
function useEntryPhase({ report, studentProgram, values, submit, mode }: EntryPhase): void {
  const kept = draftBody(entryValuesOf(report, studentProgram));
  useTellPhase(report.student_id, {
    sent: report.status === 'submitted',
    pending: submit.isPending,
    failed: submit.isError && !mode.locked,
    unsaved: unsentEdit(mode.mode === 'editing', draftBody(values), kept),
  });
}

/** Nothing shows as sent until the API says so; offline the submit fails and says so (R-REP-02). */
export function useReportEntry(initial: ReportView, studentProgram: Program) {
  const client = useQueryClient();
  const [own, setReport] = useState(initial);
  // The refetched window (can_edit, sent_at, pdf_status) reaches this open card (review 11-11).
  const report = withServerWindow(own, initial);
  const [values, setValues] = useState<FormValues>(() => entryValuesOf(initial, studentProgram));
  const [problem, setProblem] = useState<string | null>(null);
  const mode = useFormMode(report);
  const { sent: reportSent } = useStudentForm();
  const submit = useMutation({
    mutationFn: (version: number) => submitReport(report.id, submitBody(values, version)),
    onSuccess: async (view) => {
      void dropStoredDraft(view.id);
      setReport(view);
      mode.sent();
      setValues(entryValuesOf(view, studentProgram));
      reportSent(view);
      await refreshAfterSubmit(client);
    },
  });
  const form = { report, studentProgram, values };
  useRestoredDraft({ ...form, editing: mode.mode === 'editing' }, setValues);
  useEntryPhase({ ...form, submit, mode });
  const saveState = useEntryDraft(report, values, submit.isPending);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setProblem(null);
    setValues((v) => ({ ...v, [key]: value }));
  };
  const setGrade = (rubric: Rubric, grade: Grade) =>
    set('grades', { ...values.grades, [rubric]: grade });
  const check = () => submitProblem(values, report.version);
  const request = (done: () => void) => submit.mutate(report.version, { onSettled: done });
  // One request at a time: a second tap while pending does nothing (the guard, not the button).
  const send = () => sendChecked(mode.guard, { check, show: setProblem, request });
  const setAttachments = (next: (files: ReportAttachmentView[]) => ReportAttachmentView[]) =>
    setReport((r) => ({ ...r, attachments: next(r.attachments) }));

  return {
    report,
    values,
    program: values.program ?? studentProgram,
    setProgram: (next: Program) => set('program', next),
    set,
    setGrade,
    send,
    problem,
    submit,
    saveState,
    setAttachments,
    mode,
  };
}

export type ReportEntryState = ReturnType<typeof useReportEntry>;
