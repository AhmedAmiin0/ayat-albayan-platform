import { sendChecked, useDraftSave, withServerWindow } from '@ab/client-core';
import { withKeptMarks } from '@ab/client-core/mushaf';
import {
  effective,
  v2DraftBody,
  v2Problem,
  v2SubmitBody,
  v2ValuesOf,
  type ReportAttachmentView,
  type ReportContent,
  type ReportView,
  type V2Values,
} from '@ab/shared';
import type { Program } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { LESSONS_KEY } from '@/features/teaching/schedule';
import { BUNDLES, t } from '@ab/web-kit';
import { REPORTS_KEY } from '@/features/reporting/reports/api';
import { useReportApi } from '@/features/reporting/reports/report-api';
import { useReportMode } from '@/features/reporting/reports/send/use-report-mode';
import { useKeptMarks } from './use-kept-marks';

const words = () => t.reports.v2.suggest;
// A sent report stores untouched suggestions in Arabic (the bundle, or its overrides).
const storedWords = () => [BUNDLES.ar.reports.v2.suggest, t.reports.v2.suggest];

/**
 * One student's v2 report (docs/design/report-form): local values, debounced autosave to
 * /reports/:id/v2/draft while a draft, and the send with the API's own check first (v2Problem).
 */
export function useReportEntryV2(initial: ReportView, studentProgram: Program, opened = false) {
  const queryClient = useQueryClient();
  const api = useReportApi();
  const [own, setReport] = useState(initial);
  // The refetched window (can_edit, sent_at, pdf_status) reaches this open card (review 11-11).
  const report = withServerWindow(own, initial);
  const [ownValues, setValues] = useState<V2Values>(() =>
    v2ValuesOf(initial, studentProgram, storedWords()),
  );
  // docs/73: an untouched form shows and sends the saved word marks; the teacher may drop any.
  const stored = useKeptMarks(initial);
  const values = { ...ownValues, content: withKeptMarks(ownValues.content, stored) };
  const [problem, setProblem] = useState<string | null>(null);
  const mode = useReportMode(report, opened);
  const submit = useMutation({
    mutationFn: api.submitReportV2,
    onSuccess: async (view) => {
      setReport(view);
      mode.sent();
      setValues(v2ValuesOf(view, studentProgram, storedWords()));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: LESSONS_KEY }),
        queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
      ]);
    },
  });
  const draft = useDraftSave({
    id: report.id,
    body: v2DraftBody(values),
    enabled: report.status === 'draft' && !submit.isPending,
    save: (body) => api.saveDraftV2({ id: report.id, body }),
  });

  const set = <K extends keyof V2Values>(key: K, value: V2Values[K]) => {
    setProblem(null);
    setValues((v) => ({ ...v, [key]: value }));
  };
  const setContent = (change: (c: ReportContent) => ReportContent) => {
    setProblem(null);
    setValues((v) => ({ ...v, content: change(withKeptMarks(v.content, stored)) }));
  };
  // One request at a time: a second tap or Enter while pending does nothing (the guard).
  const send = () => {
    const opts = { version: report.version, words: words() };
    return sendChecked(mode.guard, {
      check: () => v2Problem(values, opts),
      show: setProblem,
      request: (done) => {
        const body = v2SubmitBody(values, opts);
        submit.mutate({ id: report.id, body }, { onSettled: done });
      },
    });
  };
  const setAttachments = (next: (files: ReportAttachmentView[]) => ReportAttachmentView[]) =>
    setReport((r) => ({ ...r, attachments: next(r.attachments) }));

  return {
    report,
    values,
    shown: effective(values, words()),
    set,
    setContent,
    send,
    problem,
    submit,
    saveState: draft.state,
    saveNow: draft.saveNow,
    setAttachments,
    mode,
  };
}

export type ReportEntryV2State = ReturnType<typeof useReportEntryV2>;
