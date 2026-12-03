import { AFTER_FIELDS, DONE_FIELDS } from '@ab/shared';
import { View } from 'react-native';
import { t, Section } from '@ab/mobile-kit';
import { AttachmentsField } from '@/teacher/report/components/AttachmentsField';
import { ChoiceChips } from '@/teacher/report/components/ChoiceChips';
import { IdentityBlock, MeetingLink } from '@/teacher/report/components/IdentityBlock';
import { ReportFooter } from '@/teacher/report/components/ReportFooter';
import { ReportTextField } from '@/teacher/report/components/ReportTextField';
import { RubricSection } from '@/teacher/report/components/RubricSection';
import { LessonFilesLink } from '@/core/nav/LessonFilesLink';
import type { ReportEntryCardProps } from './ReportEntryCard.types';
import { useReportEntryCard } from './use-report-entry-card';

/** The Google Form's sections in order (R-REP-01/02); labels verbatim; autosaved while a draft. */
export function ReportEntryCard(props: ReportEntryCardProps) {
  const { s, locked, register, label, text, attendances, programs } = useReportEntryCard(props);
  return (
    <View accessibilityLabel={label} style={{ gap: 24 }}>
      <IdentityBlock lesson={props.form.lesson} entry={props.entry} />
      <ChoiceChips
        label={t.reports.program}
        items={programs}
        value={s.program}
        onChange={s.setProgram}
        disabled={locked}
        required
      />
      <ChoiceChips
        label={t.reports.attendance}
        items={attendances}
        value={s.values.attendance}
        onChange={(a) => s.set('attendance', a)}
        disabled={locked}
        invalid={s.problem === 'missing_attendance'}
        required
        register={register('attendance')}
      />
      <MeetingLink lesson={props.form.lesson} />
      <Section title={t.reports.done}>
        {DONE_FIELDS.map((k) => (
          <ReportTextField key={k} {...text(k)} />
        ))}
      </Section>
      <RubricSection s={s} locked={locked} register={register} />
      <Section title={t.reports.notesTitle}>
        {AFTER_FIELDS.map((k) => (
          <ReportTextField key={k} {...text(k)} />
        ))}
      </Section>
      <AttachmentsField
        reportId={s.report.id}
        files={s.report.attachments}
        onChange={s.setAttachments}
        editable={!locked}
      />
      <LessonFilesLink lessonId={props.form.lesson.id} admin={false} />
      <ReportFooter s={s} block={props.form.submit_block} tz={props.tz} />
    </View>
  );
}
