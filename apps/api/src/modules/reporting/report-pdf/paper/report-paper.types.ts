import type { Tables } from '@ab/db';
import type { ReportPaperPayload } from './report-paper.schemas';

/** One time a report asked for its PDF; a later round ends this one. */
export type PaperTurn = ReportPaperPayload;

/** Whose report it is. */
export type PaperStudent = Pick<Tables<'students'>, 'id' | 'name'>;

export interface WantedPaper {
  /** The teacher's edit window is over from here on. */
  from: Date;
}
