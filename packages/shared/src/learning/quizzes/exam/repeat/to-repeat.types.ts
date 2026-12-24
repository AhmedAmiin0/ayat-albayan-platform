import type { ExamPlace } from '../part';
import type { ExamTap } from '../taps';

export interface HeardExam {
  places: readonly ExamPlace[];
  taps: readonly ExamTap[];
  /** Numbers of the lost places. */
  lost: readonly number[];
}
