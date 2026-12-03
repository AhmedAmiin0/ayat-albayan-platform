import { RequiredLegend, t } from '@ab/web-kit';
import { AttendanceField } from '@/features/reporting/reports/entry/AttendanceField';
import { IdentityBlock, MeetingLinkRow } from '@/features/reporting/reports/entry/IdentityBlock';
import { ProgramField } from '@/features/reporting/reports/entry/ProgramField';
import type { IdentitySectionProps } from './IdentitySection.types';

/** Who and which lesson, the program and the attendance. */
export function IdentitySection({ lesson, entry, s }: IdentitySectionProps) {
  const { report, values } = s;
  const { locked } = s.mode;
  return (
    <section aria-label={t.reports.identity} className="grid gap-4">
      <h3 className="font-display text-h3 font-bold">{t.reports.identity}</h3>
      <IdentityBlock lesson={lesson} entry={entry} />
      {!locked && <RequiredLegend />}
      <ProgramField
        name={`${report.id}-program`}
        value={values.program}
        onChange={(p) => s.set('program', p)}
        disabled={locked}
      />
      <AttendanceField
        name={`${report.id}-attendance`}
        value={values.attendance}
        onChange={(a) => s.set('attendance', a)}
        disabled={locked}
        invalid={s.problem === 'missing_attendance'}
      />
      <MeetingLinkRow lesson={lesson} />
    </section>
  );
}
