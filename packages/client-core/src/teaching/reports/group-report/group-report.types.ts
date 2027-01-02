import type { LessonView } from '@ab/schedule';
import type { ReportFormEntry } from '@ab/shared';

/** What the row of students reads of the form's answer. */
export interface StepEntry {
  student: Pick<ReportFormEntry['student'], 'id' | 'name'>;
  report: Pick<ReportFormEntry['report'], 'status'>;
}

/** One student of the lesson in the row over the form. */
export interface ReportStep {
  id: string;
  name: string;
  sent: boolean;
}

export interface StudentStepsInput {
  entries: readonly StepEntry[];
  /** The student whose row was pressed to come here. */
  asked?: string | undefined;
}

/** The line after a first send: for whom, and who is still missing (nobody: all are sent). */
export interface SentNotice {
  name: string;
  left: string[];
}

export interface StudentSteps {
  steps: ReportStep[];
  /** The student whose form is shown. */
  current: string | undefined;
  sentCount: number;
  /** The students without a sent report. */
  missing: ReportStep[];
  notice: SentNotice | null;
  /** Counts the forms that opened by themselves: each one takes the focus and the page's top. */
  turn: number;
  /** Leaving now would forget somebody: one report is sent and another is missing. */
  asks: boolean;
  pick: (studentId: string) => void;
  /** This student's report was received; a saved correction changes nothing here. */
  sent: (studentId: string) => void;
  writeMissing: () => void;
}

/** A student as every lesson list answers them: the report is absent in an old cache. */
export interface ReportSeat {
  id: string;
  report?: { status: 'draft' | 'submitted' } | null | undefined;
}

export interface SeatedLesson<S extends ReportSeat> extends Pick<LessonView, 'status'> {
  students: readonly S[];
}

export interface NamedSeat extends ReportSeat {
  name: string;
}

export interface MissingReportText {
  /** «{names}»: everybody who still waits. */
  left: string;
  /** «{name}»: the student whose form the button opens. */
  write: string;
  separator: string;
}

/** `left` and `write` are null unless one student's report is sent and another's is not. */
export interface MissingReportWords {
  left: (lesson: SeatedLesson<NamedSeat>) => string | null;
  write: (lesson: SeatedLesson<NamedSeat>) => string | null;
  /** In place of a status that says «held»: also while no report at all is sent. */
  held: (lesson: SeatedLesson<NamedSeat>) => string | null;
}

/** `t.reports.group` and the list separator. */
export interface StepText {
  words: { count: string; sentLeft: string; allSent: string; leave: { body: string } };
  separator: string;
}

export interface StepLines {
  count: string;
  notice: string;
  leaving: string;
}
