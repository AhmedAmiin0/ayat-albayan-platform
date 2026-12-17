import type { LiveReadAt } from '@ab/client-core';
import type { RunningLesson } from '@ab/shared';

export interface RunningLessonBannerProps {
  lesson: RunningLesson;
  /** The read's server_now and the UI time shown since it. */
  at: LiveReadAt;
  /** The viewer's zone: the end time reads in it. */
  tz: string;
  /** Whose lesson (a list of several); absent in the lesson's own chat. */
  name?: string | undefined;
  onJoin: (lessonId: string) => void;
  /** A join on its way. */
  busy?: boolean | undefined;
}

export interface RunningLessonBannerView {
  title: string;
  /** «N min in · ends 5:45 pm». */
  meta: string;
  /** The words read as one line. */
  label: string;
  /** «Join», or «Back to the lesson» when the viewer is in the room. */
  action: string;
  join: () => void;
}
