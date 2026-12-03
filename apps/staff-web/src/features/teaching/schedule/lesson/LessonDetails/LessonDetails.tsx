import { Avatar, StatusChip, t } from '@ab/web-kit';
import { DetailRow } from '@/features/teaching/schedule/lesson/DetailRow';
import { LessonTags } from '@/features/teaching/schedule/lesson/LessonTags';
import { TeacherConfirmedTag } from '@/features/teaching/schedule/lesson/TeacherConfirmedTag';
import { ConflictsRow } from './ConflictsRow';
import { JoinLink } from './JoinLink';
import type { LessonDetailsProps } from './LessonDetails.types';
import { StudentsRow } from './StudentsRow';
import { TimeRow } from './TimeRow';
import { useLessonDetails } from './use-lesson-details';

export function LessonDetails(props: LessonDetailsProps) {
  const s = useLessonDetails(props);
  const { lesson } = s;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip {...s.chip} className="justify-self-start" />
        <LessonTags lesson={lesson} />
        <TeacherConfirmedTag lesson={lesson} />
      </div>
      <dl className="grid gap-3">
        <TimeRow {...s.time} />
        {s.missedText && (
          <DetailRow label={t.booking.makeup.missedLabel}>
            {s.missedText}
            <span className="block text-xs text-ink-2">{t.booking.makeup.noUnit}</span>
          </DetailRow>
        )}
        <DetailRow label={t.schedule.duration}>{s.length}</DetailRow>
        <DetailRow label={t.schedule.teacher}>
          <span className="flex items-center gap-2.5">
            <Avatar
              name={s.teacherName}
              id={lesson.teacher.id}
              src={lesson.teacher.avatar_url}
              size="md"
              decorative
            />
            {s.teacherName}
          </span>
        </DetailRow>
        <StudentsRow students={lesson.students} />
        <DetailRow label={t.lessons.joinLink}>
          <JoinLink platform={s.platform} link={lesson.meeting_link} />
        </DetailRow>
        {lesson.override_reason && (
          <DetailRow label={t.booking.overrideReason}>{lesson.override_reason}</DetailRow>
        )}
        <ConflictsRow lines={s.conflictLines} />
        {lesson.cancel_reason && (
          <DetailRow label={t.lessons.reason}>{lesson.cancel_reason}</DetailRow>
        )}
      </dl>
    </>
  );
}
