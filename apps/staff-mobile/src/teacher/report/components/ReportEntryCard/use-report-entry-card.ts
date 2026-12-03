import { ATTENDANCES, PROGRAMS } from '@ab/catalog';
import { textRequired, type TextKey } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { useReportEntry } from '@/teacher/report/hooks/use-report-entry';
import { useScrollToInvalid } from '@/teacher/report/hooks/use-scroll-to-invalid';
import { firstInvalidQuestion } from '@/teacher/report/hooks/first-invalid';
import type { ReportEntryCardProps } from './ReportEntryCard.types';

export function useReportEntryCard({ entry, scroll }: ReportEntryCardProps) {
  const s = useReportEntry(entry.report, entry.student.program);
  const { report, values } = s;
  const { locked } = s.mode;
  const needsText = (k: TextKey) => textRequired(k, values.attendance, report.version);
  const firstInvalid = firstInvalidQuestion(s.problem, values, needsText);
  const register = useScrollToInvalid(scroll, { problem: s.problem, firstInvalid });
  return {
    s,
    locked,
    register,
    attendances: ATTENDANCES.map((a) => ({ value: a, label: t.enums.attendance[a] })),
    programs: PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] })),
    label: t.reports.entryFor.replace('{name}', entry.student.name),
    text: (k: TextKey) => ({
      label: t.reports[k],
      value: values[k],
      onChange: (v: string) => s.set(k, v),
      disabled: locked,
      required: needsText(k),
      invalid: s.problem === 'missing_text' && needsText(k) && !values[k].trim(),
      register: register(k),
    }),
  };
}
