import type { LiveReadAt } from '@ab/client-core';
import type { TeacherChannelRow, TeacherRunningLesson } from '@ab/shared';

export interface TeacherLiveBarProps {
  /** The chat list's rows: they name the students. */
  rows: readonly TeacherChannelRow[];
  tz: string;
}

export interface TeacherLiveBarView {
  items: { lesson: TeacherRunningLesson; name: string }[];
  at: LiveReadAt;
  join: (lessonId: string) => void;
}
