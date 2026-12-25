import { EmptyState, t } from '@ab/web-kit';
import { AllLeavesLink } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/AllLeavesLink';

/** The list is computed, so this leave may have lessons again (docs/81 §5.2). */
export function AllDecided() {
  const W = t.hr.standIn.web;
  return (
    <EmptyState title={W.allDecided} action={<AllLeavesLink />}>
      {W.allDecidedHint}
    </EmptyState>
  );
}
