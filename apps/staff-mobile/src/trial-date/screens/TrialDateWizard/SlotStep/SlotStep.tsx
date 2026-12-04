import { ReviewStep } from '@/trial-date/screens/TrialDateWizard/ReviewStep';
import { TrialSlotStep } from '@/trial-date/fields/TrialSlotStep';
import type { StepViewProps } from '@/trial-date/screens/TrialDateWizard/TrialDateWizard.types';

/** The free slots of the picked teacher; with no teacher the review shows instead. */
export function SlotStep(props: StepViewProps) {
  const { wizard: w, history } = props;
  if (!w.draft.teacher) return <ReviewStep {...props} />;
  return (
    <TrialSlotStep
      teacherId={w.draft.teacher.id}
      tz={w.draft.tz}
      durationMin={w.draft.durationMin}
      excludeLessonId={history.upcoming_id ?? undefined}
      onLength={w.setLength}
      onPick={w.pickSlot}
    />
  );
}
