import type { TrialDateResult } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import { useRef, useState } from 'react';
import { useFocusOnChange } from '@ab/web-kit';
import { stepReady, stepsOf, type BookingDraft, type StepKey } from '@/features/teaching/booking/draft/draft';
import { isNewStudent } from '@/features/teaching/booking/steps/who/new-student';
import { useCourseClean } from '@/features/teaching/booking/steps/review/SeriesCheck';
import { useReportProgress } from '@/features/teaching/booking/use-report-progress';
import type { BookingWizardProps } from './BookingWizard.types';

const firstStep = (p: BookingWizardProps): StepKey =>
  p.initialStep ?? stepsOf(p.initial)[0] ?? 'students';

const isCourseSlot = (draft: BookingDraft, step: StepKey): boolean =>
  step === 'slot' && Boolean(draft.course);

const isNewcomerStep = (draft: BookingDraft, step: StepKey, props: BookingWizardProps): boolean =>
  step === 'students' && isNewStudent(draft) && !props.primary;

/** Which hint shows under the step, and whether «next» is open. */
function useStepGates(draft: BookingDraft, step: StepKey, props: BookingWizardProps) {
  // The assistant's course leaves the slot step only on a clean series check (no clash, no error).
  const clean = useCourseClean(draft);
  const filled = stepReady(draft, step);
  const courseWaits = isCourseSlot(draft, step) && !clean;
  return {
    ready: filled && !courseWaits,
    fillRequired: isNewcomerStep(draft, step, props) && !filled,
    courseNeedsCheck: filled && courseWaits,
  };
}

/** Draft, step, results and the step gates of the booking wizard. */
export function useBookingWizard(props: BookingWizardProps) {
  const { onChoice } = props;
  const [draft, setDraft] = useState(props.initial);
  const [step, setStep] = useState<StepKey>(() => firstStep(props));
  const [booked, setBooked] = useState<BookingResult | null>(null);
  const [trialDone, setTrialDone] = useState<TrialDateResult | null>(null);
  useReportProgress({ draft, step, booked, trialDone }, props.onProgress);
  const section = useRef<HTMLElement>(null);
  useFocusOnChange(section, step);
  const patch = (p: Partial<BookingDraft>) => {
    setDraft((d) => ({ ...d, ...p }));
    if (p.pkg || p.kind) onChoice?.({ kind: p.kind ?? draft.kind, pkg: p.pkg ?? draft.pkg });
  };
  const steps = stepsOf(draft);
  const index = steps.indexOf(step);
  const go = (to: number) => setStep(steps[to] ?? step);
  const gates = useStepGates(draft, step, props);
  return {
    draft, step, setStep, booked, setBooked, trialDone, setTrialDone, section, patch, steps,
    index, go, ...gates,
  };
}
