import type { LessonTarget } from '@/links/lesson-target.types';

export interface LessonLinkScreenView {
  target: LessonTarget;
  /** The https link the route came from, for the invalid screen's browser fallback. */
  linkUrl: string;
  goHome: () => void;
  /** Reads again every read that failed with nothing cached. */
  retry: () => void;
}
