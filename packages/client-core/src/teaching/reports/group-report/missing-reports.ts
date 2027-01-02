import { isClosedLesson } from '@ab/schedule';
import { fillSlots } from '../v2-text';
import type {
  MissingReportText,
  MissingReportWords,
  NamedSeat,
  ReportSeat,
  SeatedLesson,
} from './group-report.types';

const isSent = (s: ReportSeat): boolean => s.report?.status === 'submitted';

/**
 * The students still without a sent report once another student of the lesson has one. Empty
 * before the first send, when the lesson's own words («write», «continue») already say it.
 */
export function missingReports<S extends ReportSeat>(lesson: SeatedLesson<S>): S[] {
  const started = !isClosedLesson(lesson.status) && lesson.students.some(isSent);
  return started ? lesson.students.filter((s) => !isSent(s)) : [];
}

/** Whose form the lesson's one report button opens; undefined lets the form choose. */
export const reportStudentId = (lesson: SeatedLesson<ReportSeat>): string | undefined =>
  missingReports(lesson)[0]?.id;

/** `text` is read on every call: the bundle may be switched. */
export function missingReportWords(text: () => MissingReportText): MissingReportWords {
  const names = (lesson: SeatedLesson<NamedSeat>) => missingReports(lesson).map((s) => s.name);
  return {
    left: (lesson) => {
      const waiting = names(lesson).join(text().separator);
      return waiting ? fillSlots(text().left, { names: waiting }) : null;
    },
    write: (lesson) => {
      const [name] = names(lesson);
      return name ? fillSlots(text().write, { name }) : null;
    },
  };
}
