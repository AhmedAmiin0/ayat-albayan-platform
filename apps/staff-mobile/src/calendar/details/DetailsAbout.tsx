import { conflictLine } from '@/booking';
import { t } from '@ab/mobile-kit';
import { usePlatformClassroom } from '@/core/lib/query/public-config';
import { DetailsFact, DetailsGroup, DetailsLine } from './DetailsGroup';
import { DetailsLink } from './DetailsLink';
import { teacherLabel, type DetailsLesson } from './details-text';
import type { StaffTree as DetailsRole } from '@ab/client-core';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { DetailsTeacher } from './DetailsTeacher';
import { DetailsChat } from './DetailsChat';

/** Neither field sent (sales never get the way in) means unknown, not "no link". */
const linkKnown = (l: DetailsLesson): boolean =>
  l.meeting_link !== undefined || l.platform_classroom !== undefined;

/** Clashes found by the daily job (R-SCH-04) show in the bad tone; link omitted when unknown. */
interface DetailsAboutProps {
  lesson: DetailsLesson;
  role: DetailsRole;
  /** Closes the sheet before the teacher's chat opens. */
  onLeave: () => void;
}

export function DetailsAbout({ lesson, role, onLeave }: DetailsAboutProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const platform = usePlatformClassroom(lesson.platform_classroom);
  // The override reason and the generated clashes are the admin's (no teacher screen shows them).
  const admin = role === 'admin';
  const conflicts = admin ? (lesson.conflicts ?? []) : [];
  return (
    <DetailsGroup label={t.lessons.sheet.about}>
      <DetailsFact label={t.schedule.teacher}>
        <DetailsTeacher teacher={lesson.teacher} photo={admin} />
        {role === 'teacher' ? null : (
          <DetailsChat
            role={role}
            who="teacher"
            id={lesson.teacher.id}
            name={teacherLabel(lesson.teacher)}
            onLeave={onLeave}
          />
        )}
      </DetailsFact>
      {linkKnown(lesson) ? (
        <DetailsLink link={lesson.meeting_link ?? null} platform={platform} />
      ) : null}
      {admin && lesson.override_reason ? (
        <DetailsFact label={t.booking.overrideReason}>{lesson.override_reason}</DetailsFact>
      ) : null}
      {lesson.cancel_reason ? (
        <DetailsFact label={t.lessons.reason}>{lesson.cancel_reason}</DetailsFact>
      ) : null}
      {conflicts.length > 0 ? (
        <DetailsFact label={t.schedule.needsReview}>
          <DetailsLine tone="bad">{t.schedule.generatedConflict}</DetailsLine>
          {conflicts.map((c, i) => (
            <DetailsLine key={`${c.kind}-${i}`}>{conflictLine(c, cycle, tz)}</DetailsLine>
          ))}
        </DetailsFact>
      ) : null}
    </DetailsGroup>
  );
}
