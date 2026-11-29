import type { TrialDateResult } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import type { ReactNode } from 'react';
import { chatPhone, subscribeTarget } from '@/features/teaching/booking/steps/review/booked';
import { BookedPanel } from '@/features/teaching/booking/steps/review/BookedPanel';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import { TrialDonePanel } from '@/features/teaching/booking/trial-date/dialog/TrialDonePanel';

interface WizardDone {
  draft: BookingDraft;
  booked: BookingResult | null;
  trialDone: TrialDateResult | null;
}

/** The panel that replaces the wizard once a trial date or a booking is saved, else null. */
export function wizardDone({ draft, booked, trialDone }: WizardDone): ReactNode {
  if (trialDone) return <TrialDonePanel result={trialDone} tz={draft.tz} />;
  if (!booked || !draft.teacher) return null;
  return (
    <BookedPanel
      result={booked}
      teacherId={draft.teacher.id}
      tz={draft.tz}
      kind={draft.kind}
      subscribeFor={subscribeTarget(draft, booked)}
      chatPhone={chatPhone(draft)}
    />
  );
}
