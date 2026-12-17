import type { RunningBannerLines, RunningLessonBannerProps as SharedProps } from '@ab/client-core';

/** The shared banner contract (the web kit takes the same). */
export type RunningLessonBannerProps = SharedProps;

/** The shared banner words, read as one line on the phone, and its one way in. */
export type RunningLessonBannerView = RunningBannerLines & { join: () => void };
