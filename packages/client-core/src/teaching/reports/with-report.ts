import type { ReportFormResponse, ReportView } from '@ab/shared';

interface ReportChange {
  id: string;
  change: (report: ReportView) => ReportView;
}

/** The form read before, with one report of it changed. */
export function changeReport(
  form: ReportFormResponse | undefined,
  { id, change }: ReportChange,
): ReportFormResponse | undefined {
  if (!form) return form;
  const entries = form.entries.map((e) =>
    e.report.id === id ? { ...e, report: change(e.report) } : e,
  );
  return { ...form, entries };
}

/** The form read before, with this report as the server has it now. */
export const withReport = (
  form: ReportFormResponse | undefined,
  view: ReportView,
): ReportFormResponse | undefined => changeReport(form, { id: view.id, change: () => view });
