import { sharedCourseText, sharedTieText } from '@ab/client-core';
import type { CourseTie } from '@ab/schedule';
import { lessonWhenAt } from '@ab/shared';
import { t, useClock, useViewerTz } from '@ab/web-kit';

/** The way out of a course another student shares (R-SCH-14), in the viewer's clock. */
export function useSharedCourse() {
  const clock = useClock();
  const tz = useViewerTz();
  const when = (at: string) => lessonWhenAt(new Date(at), { tz, ...clock });
  const texts = { words: t.lessons.shared, when };
  const textOf = (error: unknown) => sharedCourseText(error, texts);
  return {
    /** Null for any other error, and for a refusal without a name. */
    textOf,
    /** Of a check before the write; the plain refusal when nobody is named. */
    blockText: (tie: CourseTie | null | undefined) =>
      tie?.student ? sharedTieText(tie, texts) : t.subscriptions.cancel.errors.course_unattributed,
    /** Over a form's table of codes: its line names the student too. */
    messagesOf: (error: unknown): Record<string, string> => {
      const text = textOf(error);
      return text === null ? {} : { course_unattributed: text };
    },
  };
}
