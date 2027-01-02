import { changeReport, readAgainIfReading } from '@ab/client-core';
import type { ReportFormResponse, ReportView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useReportApi } from '@/features/reporting/reports/report-api';

interface FormCopy {
  /** The report as the server answered it. */
  onSaved: (view: ReportView) => void;
  change: (change: (report: ReportView) => ReportView) => void;
}

/**
 * The form read before follows every save: a form that is opened again starts from it, and its
 * autosave would write an older text over the saved one. The open form keeps its own values.
 * A saved text is no fresh read: the copy stays stale, so a form opened again is also read anew.
 */
export function useFormCopy({ id, lesson_id }: Pick<ReportView, 'id' | 'lesson_id'>): FormCopy {
  const client = useQueryClient();
  const { formKey } = useReportApi();
  const change: FormCopy['change'] = (next) =>
    client.setQueryData<ReportFormResponse>(
      formKey(lesson_id),
      (form) => changeReport(form, { id, change: next }),
      { updatedAt: 0 },
    );
  const onSaved: FormCopy['onSaved'] = (view) => {
    change(() => view);
    readAgainIfReading(client, formKey(lesson_id));
  };
  return { change, onSaved };
}
