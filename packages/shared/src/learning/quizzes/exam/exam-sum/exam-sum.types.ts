import type { SchemeBody, SchemePart } from '../../schemes';
import type { ExamPlace } from '../part';
import type { ExamTap } from '../taps';
import type { ExamPlaceSum } from './exam-sum.schemas';

export interface ExamSession {
  /** The copy frozen when the exam began. */
  scheme: SchemeBody;
  places: readonly ExamPlace[];
  taps: readonly ExamTap[];
  /** Quarter points by part key, for the parts the examiner gives. */
  given: Readonly<Record<string, number>>;
}

/** A heard place before it is known what it costs. */
export type HeardPlace = Omit<ExamPlaceSum, 'costs'>;

/** What each place costs in one part, in the order of the places. */
export interface PartCosts {
  part: SchemePart;
  costs: readonly number[];
}
