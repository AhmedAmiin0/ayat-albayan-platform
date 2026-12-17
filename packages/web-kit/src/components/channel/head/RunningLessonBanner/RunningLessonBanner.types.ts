import type {
  RunningBannerLines,
  RunningLessonBannerProps as SharedBannerProps,
} from '@ab/client-core';

/** The shared banner contract (the phone kit takes the same). */
export type RunningLessonBannerProps = SharedBannerProps;

/** The shared banner words and its one way in. */
export interface RunningLessonBannerView extends RunningBannerLines {
  join: () => void;
}
