import { FormAlert, t } from '@ab/web-kit';
import { AllLeavesLink } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/AllLeavesLink';

/** The leave was deleted, also while its page was open. */
export function LeaveGone() {
  return (
    <div className="grid justify-items-start gap-3">
      <FormAlert>{t.common.notFound}</FormAlert>
      <AllLeavesLink />
    </div>
  );
}
