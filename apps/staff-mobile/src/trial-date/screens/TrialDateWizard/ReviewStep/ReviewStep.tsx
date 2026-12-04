import { bookFailure } from '@/booking';
import { TrialDateReview } from '@/trial-date/components/TrialDateReview';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The picked teacher and time to confirm; a failed booking shows its reason here. */
export function ReviewStep({ wizard: w, history }: StepViewProps) {
  const { book } = w;
  return (
    <TrialDateReview
      draft={w.draft}
      history={history}
      body={w.body}
      onLink={w.setLink}
      submit={{
        busy: book.isPending,
        failure: book.isError ? bookFailure(book.error, w.cycle, w.tz) : null,
        onSubmit: w.submit,
      }}
      onChangeSlot={w.changeSlot}
    />
  );
}
