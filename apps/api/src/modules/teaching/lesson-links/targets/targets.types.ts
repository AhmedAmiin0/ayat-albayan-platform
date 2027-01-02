import type { WindowLesson } from '@ab/schedule';

export interface PageContext {
  /** The lesson's times as they stand now; null when it is not held in our classroom. */
  times: WindowLesson | null;
  /** The web app's origin (the first of WEB_ORIGIN). */
  origin: string;
  now: Date;
}
