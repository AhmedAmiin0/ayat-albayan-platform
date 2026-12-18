export interface LessonDay {
  date: string;
  text: string;
  /** Another lesson or time off is on this date at this time. */
  clash: boolean;
}

/** One weekday of the course: its label and its dates. */
export interface LessonLine {
  key: string;
  label: string;
  dates: LessonDay[];
}

export interface LessonDatesProps {
  /** The lesson count with the first and last dates, or '' until every day has a time. */
  title: string;
  lines: LessonLine[];
  /** The clash dates as one sentence, or null. */
  clash: string | null;
}
