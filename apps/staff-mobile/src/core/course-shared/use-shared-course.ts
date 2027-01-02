import { sharedCourseText, sharedTieText } from '@ab/client-core';
import type { CourseTie } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import type { ClockCycle } from '@ab/time';
import { useClockCycle, useViewerTz, whenIn } from '@/core/lib/clock';

interface ViewerAt {
  cycle: ClockCycle;
  tz: string;
}

const textsIn = ({ cycle, tz }: ViewerAt) => ({
  words: t.lessons.shared,
  when: (at: string) => whenIn(new Date(at), tz, cycle),
});

/** The refusal of a course another student shares (R-SCH-14); null for any other error. */
export const sharedText = (error: unknown, viewer: ViewerAt): string | null =>
  sharedCourseText(error, textsIn(viewer));

/** The same in the viewer's own clock. */
export function useSharedCourse() {
  const viewer = { cycle: useClockCycle(), tz: useViewerTz() };
  return {
    textOf: (error: unknown) => sharedText(error, viewer),
    /** Of a check before the write; the plain refusal when nobody is named. */
    blockText: (tie: CourseTie | null | undefined) =>
      tie?.student
        ? sharedTieText(tie, textsIn(viewer))
        : t.subscriptions.cancel.errors.course_unattributed,
  };
}
