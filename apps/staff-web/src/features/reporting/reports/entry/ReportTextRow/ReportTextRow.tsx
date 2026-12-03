import { textRequired } from '@ab/shared';
import { t } from '@ab/web-kit';
import { isTextMissing } from '@/features/reporting/reports/entry/entry-rules';
import { ReportTextField } from '@/features/reporting/reports/entry/ReportTextField';
import type { ReportTextRowProps } from './ReportTextRow.types';

/** One report text with its own required rule (by attendance and report version). */
export function ReportTextRow({ field, s }: ReportTextRowProps) {
  const { values, report } = s;
  const required = textRequired(field, values.attendance, report.version);
  const missing = isTextMissing(required, s.problem, values[field]);
  return (
    <ReportTextField
      label={t.reports[field]}
      value={values[field]}
      onChange={(v) => s.set(field, v)}
      disabled={s.mode.locked}
      required={required}
      error={missing ? t.common.required : undefined}
    />
  );
}
