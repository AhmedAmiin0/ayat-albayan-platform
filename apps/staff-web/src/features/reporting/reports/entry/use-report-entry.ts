import {
  fieldSetter,
  reportEntryValues,
  sendChecked,
  useDraftSave,
  useEntryPhase,
  useStudentForm,
  withServerWindow,
  type SaveState,
} from '@ab/client-core';
import {
  draftBody,
  submitBody,
  submitProblem,
  type FormValues,
  type ReportView,
  type Rubric,
} from '@ab/shared';
import type { Grade, Program } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useReportApi } from '@/features/reporting/reports/report-api';
import { useAttachmentList } from '@/features/reporting/reports/send/use-attachment-list';
import { useFormCopy } from '@/features/reporting/reports/send/use-form-copy';
import { useReadAgain, useServerCopy } from '@/features/reporting/reports/send/use-server-copy';
import { refreshForm } from '@/features/reporting/reports/send/use-window-close';
import { useReportMode } from '@/features/reporting/reports/send/use-report-mode';

/** The program is the report's own, else the student's prefill. */
const entryValuesOf = reportEntryValues;

/** Debounced draft save of the whole v1 form while it is a draft (R-REP-02). */
function useEntryDraft(report: ReportView, values: FormValues, sending: boolean): SaveState {
  const { id } = report;
  const { onSaved } = useFormCopy(report);
  const { saveDraft } = useReportApi();
  return useDraftSave({
    id,
    body: draftBody(values),
    enabled: report.status === 'draft' && !sending,
    save: (body) => saveDraft({ id, body }),
    ports: { onSaved },
  }).state;
}

/** The send; then every read that shows this report or its lesson refetches. */
function useSubmit(report: ReportView, onSent: (view: ReportView) => void) {
  const queryClient = useQueryClient();
  const { submitReport } = useReportApi();
  const { onSaved } = useFormCopy(report);
  return useMutation({
    mutationFn: submitReport,
    onSuccess: async (view) => {
      onSent(view);
      onSaved(view);
      // The lesson moved (completed …), the pending list shrank, and a reopened form must load the
      // sent version (this entry keeps its own state: it is keyed by report id, seeded once).
      await refreshForm(queryClient);
    },
    onError: useReadAgain(),
  });
}

/** Submit uses the API's validation; `studentProgram` prefills until the report has its own. */
export function useReportEntry(initial: ReportView, studentProgram: Program) {
  const [own, setReport] = useState(initial);
  // The refetched window (can_edit, sent_at, pdf_status) reaches this open card (review 11-11).
  const report = withServerWindow(own, initial);
  const [values, setValues] = useState<FormValues>(() => entryValuesOf(initial, studentProgram));
  const [problem, setProblem] = useState<string | null>(null);
  // A closed card shows what was saved (the newest copy), never unsaved edits (review 11-11).
  const saved = initial.version >= own.version ? initial : own;
  const shown = report.can_edit ? values : entryValuesOf(saved, studentProgram);
  const mode = useReportMode(report);
  const { sent: reportSent } = useStudentForm();
  const show = (view: ReportView) => {
    setReport(view);
    mode.sent();
    setValues(entryValuesOf(view, studentProgram));
  };
  const submit = useSubmit(report, (view) => {
    show(view);
    reportSent(view);
  });
  useServerCopy({ own, server: initial, refused: submit.isError }, show);
  useEntryPhase({ report, studentProgram, values, submit, mode });
  const saveState = useEntryDraft(report, values, submit.isPending);

  const set = fieldSetter<FormValues>(setValues, () => setProblem(null));
  const setGrade = (rubric: Rubric, grade: Grade) =>
    set('grades', { ...values.grades, [rubric]: grade });
  // One request at a time: a second tap or Enter while pending does nothing (the guard).
  const send = () =>
    sendChecked(mode.guard, {
      check: () => submitProblem(values, report.version),
      show: setProblem,
      request: (done) => {
        const body = submitBody(values, report.version);
        submit.mutate({ id: report.id, body }, { onSettled: done });
      },
    });
  const setAttachments = useAttachmentList(report, setReport);

  return {
    report,
    values: shown,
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
