import type { TrialDateResult } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import { useEffect } from 'react';
import type { BookingDraft, StepKey } from '@/features/teaching/booking/draft/draft';

interface WizardProgress {
  draft: BookingDraft;
  step: StepKey;
  booked: BookingResult | null;
  trialDone: TrialDateResult | null;
}

type OnProgress = (p: { draft: BookingDraft; step: StepKey; booked: boolean }) => void;

/** Tells the caller every draft or step change, and once the booking or trial date is done. */
export function useReportProgress(state: WizardProgress, onProgress: OnProgress | undefined): void {
  const { draft, step, booked, trialDone } = state;
  useEffect(() => {
    onProgress?.({ draft, step, booked: booked !== null || trialDone !== null });
  }, [draft, step, booked, trialDone, onProgress]);
}
