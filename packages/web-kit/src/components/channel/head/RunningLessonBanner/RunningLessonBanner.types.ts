export interface RunningLessonBannerView {
  title: string;
  /** «N min in · ends 5:45 pm». */
  meta: string;
  /** «Join», or «Back to the lesson» when the viewer is in the room. */
  action: string;
  join: () => void;
}
