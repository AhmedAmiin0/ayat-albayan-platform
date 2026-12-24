import type { ReportPaperPayload } from './report-paper.schemas';

/** One time a report asked for its PDF; a later round ends this one. */
export type PaperTurn = ReportPaperPayload;

export interface WantedPaper {
  /** The teacher's edit window is over from here on. */
  from: Date;
}
