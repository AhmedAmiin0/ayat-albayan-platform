import type { TeacherChannelRow, TeacherRunningLesson } from '@ab/shared';
import type { useTeacherChannels } from '@/student-file/channel/channel-queries';

export interface TeacherChannelsScreenView {
  list: ReturnType<typeof useTeacherChannels>;
  rows: TeacherChannelRow[];
  /** Her running lessons still offered, by student: the rows' live pills. */
  live: ReadonlyMap<string, TeacherRunningLesson>;
}
