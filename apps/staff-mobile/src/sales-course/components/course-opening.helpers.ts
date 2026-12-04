import type { BookedCourse } from '@ab/shared';

type OpeningStep = 'continue' | 'teacher';

/** The renewal choice shows only on its step, with a previous course and a known start. */
export function continueStart(
  step: OpeningStep,
  previous: BookedCourse | null | undefined,
  opensOn: string | null,
): { previous: BookedCourse; opensOn: string } | null {
  const ready = step === 'continue' && previous && opensOn;
  return ready ? { previous, opensOn } : null;
}

/** The renewal choice already names the previous course's days, so the course above omits them. */
export function repeatsPrevious(
  step: OpeningStep,
  previous: BookedCourse | null | undefined,
  changing: BookedCourse | undefined,
): boolean {
  return step === 'continue' && previous?.subscriptionId === changing?.subscriptionId;
}
