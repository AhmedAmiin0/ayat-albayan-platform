import type { BookingResult } from '@ab/schedule';
import type { TrialDateResult } from '@ab/shared';
import { useEffect, useState } from 'react';
import { stepsOf, type StepKey } from '@/features/teaching/booking/draft/draft';
import { standingStep } from './standing-step';
import { useListedDraft } from './use-listed-draft';
import type { OpenedDraft } from './wizard-draft.types';

/** What was typed, the draft as it still holds, and the step open for it until it is booked. */
export function useWizardDraft({ initial, initialStep, onProgress }: OpenedDraft) {
  const [typed, setTyped] = useState(initial);
  const [asked, setStep] = useState<StepKey>(
    () => initialStep ?? stepsOf(initial)[0] ?? 'students',
  );
  const [booked, setBooked] = useState<BookingResult | null>(null);
  const [trialDone, setTrialDone] = useState<TrialDateResult | null>(null);
  const isDone = booked !== null || trialDone !== null;
  const draft = useListedDraft(typed);
  const step = isDone ? asked : standingStep(draft, asked);
  if (step !== asked) setStep(step);
  useEffect(() => {
    onProgress?.({ draft: typed, step, booked: isDone });
  }, [typed, step, isDone, onProgress]);
  return {
    typed,
    setTyped,
    draft,
    step,
    setStep,
    booked,
    setBooked,
    trialDone,
    setTrialDone,
    isDone,
  };
}
