import type { ReportLinks } from './feedback-link';
import type { ReadyMessage } from './ready/report-ready-choice';
import type { ReportSource } from './report-pdf.source';

/** What one run did, in reports. */
export interface RunSummary {
  recovered: number;
  rendered: number;
  failed: number;
  skipped: number;
  held: number;
}

export type Outcome = Exclude<keyof RunSummary, 'recovered'>;

/** A rendered report that is not stored yet. */
export interface Printed {
  body: Uint8Array;
  source: ReportSource;
  links: ReportLinks;
  now: Date;
  /** The teacher's edit window, named in the message. */
  minutes: number;
}

export interface Published {
  path: string;
  /** The family's message, then the teacher's when report_ready_teacher is approved. */
  messages: ReadyMessage[];
}
