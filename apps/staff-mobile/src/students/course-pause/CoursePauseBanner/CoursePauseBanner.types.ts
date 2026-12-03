import type { CoursePauseView } from '@ab/shared';

export interface CoursePauseBannerProps {
  studentId: string;
  pause: CoursePauseView;
  canChange: boolean;
  /** A write went through: the file says so under the banner's place. */
  onNotice: (text: string) => void;
}
