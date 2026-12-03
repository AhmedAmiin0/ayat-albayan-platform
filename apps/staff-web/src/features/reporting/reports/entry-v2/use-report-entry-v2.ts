import { sendChecked, useDraftSave, withServerWindow } from '@ab/client-core';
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

const words = () => t.reports.v2.suggest;
// A sent report stores untouched suggestions in Arabic (the bundle, or its overrides).
const storedWords = () => [BUNDLES.ar.reports.v2.suggest, t.reports.v2.suggest];

type ReportApi = ReturnType<typeof useReportApi>;

function useV2Values(initial: ReportView, studentProgram: Program) {
  const [values, setValues] = useState<V2Values>(() =>
    v2ValuesOf(initial, studentProgram, storedWords()),
  );
  const [problem, setProblem] = useState<string | null>(null);
  const set = <K extends keyof V2Values>(key: K, value: V2Values[K]) => {
    setProblem(null);
    setValues((v) => ({ ...v, [key]: value }));
  };
  const setContent = (change: (c: ReportContent) => ReportContent) => {
    setProblem(null);
    setValues((v) => ({ ...v, content: change(v.content) }));
  };
  const reset = (view: ReportView) => setValues(v2ValuesOf(view, studentProgram, storedWords()));
  return { values, problem, setProblem, set, setContent, reset };
}

function useSubmitV2(api: ReportApi, onSent: (view: ReportView) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.submitReportV2,
    onSuccess: async (view) => {
      onSent(view);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: LESSONS_KEY }),
        queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
      ]);
    },
  });
}

/**
 * One student's v2 report (docs/design/report-form): local values, debounced autosave to
 * /reports/:id/v2/draft while a draft, and the send with the API's own check first (v2Problem).
 */
export function useReportEntryV2(initial: ReportView, studentProgram: Program, opened = false) {
  const api = useReportApi();
  const [own, setReport] = useState(initial);
  // The refetched window (can_edit, sent_at, pdf_status) reaches this open card.
  const report = withServerWindow(own, initial);
  const { values, problem, setProblem, set, setContent, reset } = useV2Values(
    initial,
    studentProgram,
  );
  const mode = useReportMode(report, opened);
  const submit = useSubmitV2(api, (view) => {
    setReport(view);
    mode.sent();
    reset(view);
  });
  const draft = useDraftSave({
    id: report.id,
    body: v2DraftBody(values),
    enabled: report.status === 'draft' && !submit.isPending,
    save: (body) => api.saveDraftV2({ id: report.id, body }),
  });
  // One request at a time: a second tap or Enter while pending does nothing (the guard).
  const send = () => {
    const opts = { version: report.version, words: words() };
    return sendChecked(mode.guard, {
      check: () => v2Problem(values, opts),
      show: setProblem,
      request: (done) => {
        submit.mutate({ id: report.id, body: v2SubmitBody(values, opts) }, { onSettled: done });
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
