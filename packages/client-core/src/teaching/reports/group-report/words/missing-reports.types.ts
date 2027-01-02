import type { LessonView } from '@ab/schedule';
import type { NameForms, NameWords } from './step-text.types';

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
/** A lesson in a list of any day. */
export interface DatedLesson extends SeatedLesson<NamedSeat>, Pick<LessonView, 'starts_at'> {}

export interface MissingReportText extends NameWords {
  /** «{names}»: everybody who still waits, by their number. */
  left: NameForms;
  /** «{name}»: the student whose form the button opens. */
  write: string;
}

/** `left` and `write` are null unless one student's report is sent and another's is not. */
export interface MissingReportWords {
  left: (lesson: SeatedLesson<NamedSeat>) => string | null;
  write: (lesson: SeatedLesson<NamedSeat>) => string | null;
  /** In place of a status that says «held»: also while no report at all is sent. */
  held: (lesson: DatedLesson, now: Date) => string | null;
}
