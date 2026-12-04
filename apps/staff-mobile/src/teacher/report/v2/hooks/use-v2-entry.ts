import { sendChecked, withServerWindow } from '@ab/client-core';
import {
  v2Problem,
  v2SubmitBody,
  type ReportAttachmentView,
  type ReportFormEntry,
} from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { refreshAfterSubmit } from '@/teacher/report/hooks/api';
import { useFormMode } from '@/teacher/report/hooks/use-form-mode';
import { dropStoredDraft } from '@/teacher/report/drafts';
import { submitReportV2 } from './api';
import { useV2Drafts } from './use-v2-drafts';
import { useV2Values } from './use-v2-values';
import { words } from './v2-words';

/** Nothing shows as sent until the API says so (form_version 2). */
export function useV2Entry(entry: ReportFormEntry) {
  const client = useQueryClient();
  const [own, setReport] = useState(entry.report);
  // The refetched window (can_edit, sent_at, pdf_status) reaches this open card (review 11-11).
  const report = withServerWindow(own, entry.report);
  const form = useV2Values(entry.report, entry.student.program);
  const { values } = form;
  const mode = useFormMode(report);
  const submit = useMutation({
    mutationFn: (version: number) =>
      submitReportV2(report.id, v2SubmitBody(values, { version, words: words() })),
    onSuccess: async (view) => {
      void dropStoredDraft(view.id);
      setReport(view);
      mode.sent();
      form.reset(view);
      await refreshAfterSubmit(client);
    },
  });
  const draft = useV2Drafts({ report, values, pending: submit.isPending, restore: form.reset });
  // One request at a time: a second tap while pending does nothing (the guard, not the button).
  const send = () =>
    sendChecked(mode.guard, {
      check: () => v2Problem(values, { version: report.version, words: words() }),
      show: form.setProblem,
      request: (done) => submit.mutate(report.version, { onSettled: done }),
    });
  const setAttachments = (next: (files: ReportAttachmentView[]) => ReportAttachmentView[]) =>
    setReport((r) => ({ ...r, attachments: next(r.attachments) }));
  return {
    entry,
    report,
    values,
    locked: mode.locked,
    mode,
    update: form.update,
    edit: form.edit,
    send,
    problem: form.problem,
    submit,
    saveState: draft.state,
    saveDraft: draft.saveNow,
    setAttachments,
  };
}

export type V2EntryState = ReturnType<typeof useV2Entry>;
