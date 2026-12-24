export interface CutReport {
  /** Text that overflows its own box while that box hides the rest (ellipsis, clip). */
  cut: string[];
  /** Text that runs past the edge of a box that hides overflow and does not scroll. */
  sliced: string[];
  /** Buttons, tabs and links under the minimum height, with their height. */
  short: string[];
}
