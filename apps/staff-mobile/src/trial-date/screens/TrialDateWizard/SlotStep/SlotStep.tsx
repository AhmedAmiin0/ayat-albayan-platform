import { ReviewStep } from '@/trial-date/screens/TrialDateWizard/ReviewStep';
import { TrialSlotStep } from '@/trial-date/fields/TrialSlotStep';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The free slots of the picked teacher; with no teacher the review shows instead. */
export function SlotStep(props: StepViewProps) {
  const {
    wizard: { draft, patch, go },
    history,
  } = props;
  if (!draft.teacher) return <ReviewStep {...props} />;
  return (
    <TrialSlotStep
      teacherId={draft.teacher.id}
      tz={draft.tz}
      durationMin={draft.durationMin}
      excludeLessonId={history.upcoming_id ?? undefined}
      onLength={(durationMin) => patch({ durationMin, startsAt: null })}
      onPick={(startsAt) => {
        patch({ startsAt });
        go('confirm');
      }}
    />
  );
}
