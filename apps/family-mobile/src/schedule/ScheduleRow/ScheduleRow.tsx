import { lessonMinutes, liveRoom } from '@ab/client-core';
import { firstName } from '@ab/schedule';
import { View } from 'react-native';
import { t, useTheme } from '@ab/mobile-kit';
import { RowText } from '@/ui';
import {
  JoinAction,
  LessonChip,
  LiveLine,
  OptionsRow,
  rangeText,
  RequestLine,
  teacherText,
} from '@/lessons';
import type { ScheduleRowProps } from './ScheduleRow.types';

/** The whole row on the student's clock, like Home and the slot picker: never two zones in one. */
export function ScheduleRow({ entry, clock: viewer, now }: ScheduleRowProps) {
  const { student, lesson } = entry;
  const clock = { ...viewer, tz: student.tz };
  const { color } = useTheme();
  const length = t.portal.app.lesson.minutes.replace('{n}', String(lessonMinutes(lesson)));
  const live = liveRoom(lesson, now);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
      <OptionsRow lesson={lesson} student={student} clock={clock} now={now}>
        <RowText
          title={rangeText(lesson, clock)}
          line={`${teacherText(lesson.teacher)} · ${length}`}
        />
        {live ? <LiveLine live={live} /> : null}
        <RequestLine
          lesson={lesson}
          clock={clock}
          ink={color.ink2}
          now={now}
          student={firstName(student.name)}
        />
      </OptionsRow>
      <LessonChip lesson={lesson} />
      <JoinAction lesson={lesson} student={student} now={now} short />
    </View>
  );
}
