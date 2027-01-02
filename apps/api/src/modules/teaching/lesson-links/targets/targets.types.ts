import type { JoinWindowConfig, WindowLesson } from '@ab/schedule';

export interface PageContext {
  /** The lesson's times as they stand now. */
  times: WindowLesson;
  /** The academy's own window: how long before the lesson its room opens. */
  win: JoinWindowConfig;
  /** The web app's origin (the first of WEB_ORIGIN). */
  origin: string;
  now: Date;
}

export interface AppPressAt {
  now: Date;
  /** A test login enters its rooms at any hour (docs/56), so it is never held back. */
  isTest: boolean;
}
