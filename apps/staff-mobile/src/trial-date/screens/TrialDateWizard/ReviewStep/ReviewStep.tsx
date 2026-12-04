import { bookFailure } from '@/booking';
import { TrialDateReview } from '@/trial-date/components/TrialDateReview';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The picked teacher and time to confirm; a failed booking shows its reason here. */
export function ReviewStep({ wizard: w, history }: StepViewProps) {
  const { draft, patch, go, book, body } = w;
  return (
    <TrialDateReview
      draft={draft}
      history={history}
      body={body}
      onLink={(meetingLink) => patch({ meetingLink })}
      submit={{
        busy: book.isPending,
        failure: book.isError ? bookFailure(book.error, w.cycle, w.tz) : null,
        onSubmit: () => body && book.mutate(body),
      }}
      onChangeSlot={() => {
        patch({ startsAt: null });
        go('slot');
      }}
    />
  );
}
