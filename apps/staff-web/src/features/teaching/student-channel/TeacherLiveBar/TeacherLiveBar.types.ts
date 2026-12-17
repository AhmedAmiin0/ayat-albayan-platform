import type { LiveReadAt } from '@ab/client-core';
import type { TeacherChannelRow, TeacherRunningLesson } from '@ab/shared';

export interface TeacherLiveBarProps {
  /** The chat list's rows: they name the students. */
  rows: readonly TeacherChannelRow[];
  tz: string;
  /** The open thread's student: her chat pins its own banner, so the bar leaves her out. */
  selected?: string | null | undefined;
}

export interface TeacherLiveBarView {
  items: { lesson: TeacherRunningLesson; name: string }[];
  at: LiveReadAt;
  join: (lessonId: string) => void;
}
