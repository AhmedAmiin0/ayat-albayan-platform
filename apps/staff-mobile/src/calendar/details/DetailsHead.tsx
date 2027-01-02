import { shownStatus, teacherConfirmed, type StaffTree } from '@ab/client-core';
import { isRunningLesson } from '@ab/shared';
import { View } from 'react-native';
import { t, StatusChip, useNow } from '@ab/mobile-kit';
import { heldReportChip } from '@/core/lib/reports';
import { LessonStatusChip } from '@/core/ui/feedback/LessonStatusChip';
import { Tag } from '@/calendar/agenda/Tag';
import type { DetailsLesson } from './details-text';

interface DetailsHeadProps {
  lesson: DetailsLesson;
  role: StaffTree;
}

/** R-SCH-09/10/11 tags; the teacher's attendance confirmation never changes status (docs/46 C4). */
export function DetailsHead({ lesson, role }: DetailsHeadProps) {
  const now = useNow();
  const left = role === 'teacher' ? heldReportChip(now)(lesson) : null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      {left ? <StatusChip {...left} /> : <LessonStatusChip status={shownStatus(lesson)} full />}
      {isRunningLesson(lesson, now) ? (
        <StatusChip tone="ok" glyph="fill" label={t.lessons.sheet.live} />
      ) : null}
      {lesson.trial ? <Tag>{t.schedule.trialTag}</Tag> : null}
      {lesson.makeup ? <Tag>{t.booking.makeup.tag}</Tag> : null}
      {lesson.time_edit ? <Tag>{t.lessons.timeEdit.tag}</Tag> : null}
      {teacherConfirmed(lesson) ? (
        <StatusChip tone="ok" glyph="fill" size="sm" label={t.teacherBoard.teacherConfirmed} />
      ) : null}
    </View>
  );
}
