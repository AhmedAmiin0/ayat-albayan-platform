import type { Tables } from '@ab/db';
import type { ReportPaperPayload } from './report-paper.schemas';

/** One time a report asked for its PDF; a later round ends this one. */
export type PaperTurn = ReportPaperPayload;

/** A report without a PDF, as a person finds it: by its student and the time of its lesson. */
export interface FailedPaper {
  student: Pick<Tables<'students'>, 'id' | 'name'>;
  startsAt: Date;
}

export interface WantedPaper {
  /** The teacher's edit window is over from here on. */
  from: Date;
}
