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
