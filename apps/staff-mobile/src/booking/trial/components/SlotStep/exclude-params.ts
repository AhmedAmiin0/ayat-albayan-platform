import type { ExcludeParams, SlotStepProps } from './SlotStep.types';

/** `studentIds` + `excludeCourse` when a course's own lessons move; `excludeLessonId` a trial. */
export function excludeParams(
  exclude: SlotStepProps['exclude'],
  excludeLessonId?: string,
): ExcludeParams {
  const lesson = excludeLessonId ? { excludeLessonId } : {};
  return exclude
    ? { studentIds: exclude.studentIds.join(','), excludeCourse: exclude.course, ...lesson }
    : lesson;
}
