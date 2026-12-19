import type { LessonCallPort } from './lesson-call.port';

const nothing = (): void => undefined;

/** iOS and builds without the module: the API sends them the visible push instead. */
export const noopLessonCall: LessonCallPort = {
  available: false,
  show: nothing,
  cancel: nothing,
  canFullScreen: () => Promise.resolve(false),
  openFullScreenSettings: nothing,
  answer: nothing,
  decline: nothing,
};
