import { ReportFormScreen } from '@/teacher/report/screens/ReportFormScreen';

/** The student file's copy of the form (app/teacher/students/report): back stays in that stack. */
export function StudentReportFormScreen() {
  return <ReportFormScreen list="/teacher/students" />;
}
