import { REPORT_RUBRICS } from '@ab/shared';
import { RequiredMark, t } from '@ab/web-kit';
import { gradesRequired, isGradeMissing } from '@/features/reporting/reports/entry/entry-rules';
import { GradePicker } from '@/features/reporting/reports/entry/GradePicker';
import type { GradesSectionProps } from './GradesSection.types';

/** The rubric grades and the overall grade. */
export function GradesSection({ s }: GradesSectionProps) {
  const { report, values, problem } = s;
  const { locked } = s.mode;
  const required = gradesRequired(values.attendance);
  return (
    <section aria-label={t.reports.detailTitle} className="grid">
      <h3 className="font-display text-h3 font-bold">{t.reports.detailTitle}</h3>
      <p className="mb-1 mt-3 text-sm font-semibold">
        {t.reports.rubricTitle}
        {required && <RequiredMark />}
      </p>
      {REPORT_RUBRICS.map((r) => (
        <GradePicker
          key={r}
          name={`${report.id}-${r}`}
          label={t.reports.rubric[r]}
          value={values.grades[r]}
          onChange={(g) => s.setGrade(r, g)}
          disabled={locked}
          required={required}
          invalid={isGradeMissing(required, problem, values.grades[r])}
        />
      ))}
      <GradePicker
        emphasis
        name={`${report.id}-overall`}
        label={t.reports.overall}
        value={values.overall}
        onChange={(g) => s.set('overall', g)}
        disabled={locked}
        required={required}
        invalid={isGradeMissing(required, problem, values.overall)}
      />
    </section>
  );
}
