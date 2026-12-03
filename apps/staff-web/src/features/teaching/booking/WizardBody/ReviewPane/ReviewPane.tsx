import { ReviewStep } from '@/features/teaching/booking/steps/review/ReviewStep';
import { TrialReviewStep } from '@/features/teaching/booking/trial-date/dialog/TrialReviewStep';
import type { WizardBodyProps } from '@/features/teaching/booking/WizardBody/WizardBody.types';

export function ReviewPane({ draft, patch, onGoto, onBooked, onTrialDone }: WizardBodyProps) {
  if (draft.trialDate) {
    return (
      <TrialReviewStep
        draft={draft}
        onChangeSlot={() => onGoto('slot')}
        onPatch={patch}
        onDone={(r) => onTrialDone?.(r)}
      />
    );
  }
  return (
    <ReviewStep
      draft={draft}
      onMeetingLink={(meetingLink) => patch({ meetingLink })}
      onChangeSlot={() => onGoto('slot')}
      onInvoice={() => onGoto('invoice')}
      onBooked={onBooked}
      onPatch={patch}
    />
  );
}
