import { RunningLessonBanner, t } from '@ab/web-kit';
import type { TeacherLiveBarProps } from './TeacherLiveBar.types';
import { useTeacherLiveBar } from './use-teacher-live-bar';

/** The chat list's top bar (docs/72 Part 7 item 4): one named banner per running lesson. */
export function TeacherLiveBar(p: TeacherLiveBarProps) {
  const { items, at, join } = useTeacherLiveBar(p);
  if (items.length === 0) return null;
  return (
    <section aria-label={t.lessonLive.liveBar} className="grid gap-2">
      {items.map(({ lesson, name }) => (
        <RunningLessonBanner
          key={lesson.lesson_id}
          lesson={lesson}
          at={at}
          tz={p.tz}
          name={name}
          onJoin={join}
        />
      ))}
    </section>
  );
}
