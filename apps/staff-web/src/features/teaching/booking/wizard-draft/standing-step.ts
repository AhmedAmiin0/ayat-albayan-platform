import { stepsOf, type BookingDraft, type StepKey } from '@/features/teaching/booking/draft/draft';

/** Every step after the teacher's builds on the picked teacher: without one it cannot stay open. */
export function standingStep(draft: BookingDraft, step: StepKey): StepKey {
  const steps = stepsOf(draft);
  const needsTeacher = steps.indexOf(step) > steps.indexOf('teacher');
  return needsTeacher && draft.teacher === null ? 'teacher' : step;
}
