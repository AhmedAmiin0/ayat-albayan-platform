import type { ReportFormResponse, ReportView } from '../reports/report-routes';

// Test-only lesson report rows shared by web and mobile tests, never imported by app code.

export const FULL_GRADES = {
  recitation: 'excellent',
  memorization: 'very_good',
  revision: 'good',
  tajweed: 'very_good',
  engagement: 'excellent',
  commitment: 'excellent',
} as const;

const NO_GRADES = {
  recitation: null,
  memorization: null,
  revision: null,
  tajweed: null,
  engagement: null,
  commitment: null,
};

export function reportView(over: Partial<ReportView> = {}): ReportView {
  return {
    id: 'r-1',
    lesson_id: 'l-1',
    student_id: 's-1',
    teacher_id: 't-abrar',
    attendance: null,
    program: 'quran',
    recited: null,
    new_memorization: null,
    revision: null,
    theory: null,
    grades: { ...NO_GRADES },
    grade_overall: null,
    notes: null,
    homework: null,
    next_plan: null,
    status: 'draft',
    version: 0,
    submitted_at: null,
    edited_at: null,
    pdf_status: null,
    pdf_error: null,
    sent_at: null,
    attachments: [],
    can_edit: true,
    edit_until: null,
    form_version: 1,
    content: null,
    ...over,
  };
}

/** The same form with a second student, `s-2` «آية» with report `r-2`, of another family. */
export function withSibling(
  form: ReportFormResponse,
  report: Partial<ReportView> = {},
): ReportFormResponse {
  const second = form.entries.slice(0, 1).map((entry) => ({
    ...entry,
    student: { ...entry.student, id: 's-2', code: 'AB-0200', name: 'آية' },
    report: {
      ...reportView({ form_version: entry.report.form_version, content: entry.report.content }),
      id: 'r-2',
      student_id: 's-2',
      ...report,
    },
  }));
  return { ...form, entries: [...form.entries, ...second] };
}
