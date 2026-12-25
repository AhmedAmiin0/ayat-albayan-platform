import { chatPhone, subscribeTargets } from '@/features/teaching/booking/steps/review/booked';
import { BookedPanel } from '@/features/teaching/booking/steps/review/BookedPanel';
import { TrialDonePanel } from '@/features/teaching/booking/trial-date/dialog/TrialDonePanel';
import type { WizardDoneProps } from './WizardDone.types';

/** What was made, once the booking or the trial's new date is saved. */
export function WizardDone({ sent, booked, trialDone }: WizardDoneProps) {
  if (trialDone) return <TrialDonePanel result={trialDone} tz={sent.tz} />;
  if (!booked || !sent.teacher) return null;
  return (
    <BookedPanel
      result={booked}
      teacherId={sent.teacher.id}
      tz={sent.tz}
      kind={sent.kind}
      subscribeFor={subscribeTargets(sent, booked)}
      chatPhone={chatPhone(sent)}
    />
  );
}
