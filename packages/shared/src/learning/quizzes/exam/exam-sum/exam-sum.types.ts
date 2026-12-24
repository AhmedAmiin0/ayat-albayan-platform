import type { SchemeBody } from '../../schemes';
import type { ExamPlace } from '../part';
import type { ExamTap } from '../taps';

export interface ExamSession {
  /** The copy frozen when the exam began. */
  scheme: SchemeBody;
  places: readonly ExamPlace[];
  taps: readonly ExamTap[];
  /** Quarter points by part key, for the parts the examiner gives. */
  given: Readonly<Record<string, number>>;
}
