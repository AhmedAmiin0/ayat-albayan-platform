import { View } from 'react-native';
import { ErrorLine, RunningLessonBanner, space } from '@ab/mobile-kit';
import type { TeacherLiveBarProps } from './TeacherLiveBar.types';
import { useTeacherLiveBar } from './use-teacher-live-bar';

/** The chat list's top bar (docs/72 Part 7 item 4): one named banner per running lesson. */
export function TeacherLiveBar(p: TeacherLiveBarProps) {
  const v = useTeacherLiveBar(p);
  if (v.items.length === 0) return null;
  return (
    <View testID="teacher-live-bar" style={{ gap: space[2], paddingBottom: space[2] }}>
      {v.items.map(({ lesson, name }) => (
        <RunningLessonBanner
          key={lesson.lesson_id}
          lesson={lesson}
          at={v.at}
          tz={v.tz}
          name={name}
          onJoin={v.join}
          busy={v.busy}
        />
      ))}
      {v.error ? <ErrorLine message={v.error} /> : null}
    </View>
  );
}
