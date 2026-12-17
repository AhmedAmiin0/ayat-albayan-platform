import type { RunningLessonBannerProps as SharedBannerProps } from '@ab/client-core';

/** The shared banner contract (the web kit takes the same). */
export type RunningLessonBannerProps = SharedBannerProps;

export interface RunningLessonBannerView {
  title: string;
  /** «N min in · ends 5:45 pm», or «N min in · the lesson time is over» past ends_at. */
  meta: string;
  /** The words read as one line. */
  label: string;
  /** «Join», «Back to the lesson» when inside, or null (no button) past ends_at. */
  action: string | null;
  join: () => void;
}
