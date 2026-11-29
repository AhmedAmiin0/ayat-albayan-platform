import { canPickTrialDate, type SalesFamilyStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import { hasCourse } from '@/features/sales/sales-money/SalesSubscribeAction';
import type {
  Choice,
  ChoiceEntry,
  ChoiceSetters,
  SalesFamilyState,
} from './use-sales-family-actions.types';

const isMine = (s: SalesFamilyStudent) => s.mine !== false;

/**
 * Course days for any child of the family (sales.renew_any, docs/16 row 38); a new trial date
 * only for her own students without a running subscription.
 */
export function familyChoices(
  students: SalesFamilyStudent[],
  set: ChoiceSetters,
): Record<Choice, ChoiceEntry> {
  const own = students.filter(isMine);
  return {
    course: {
      title: t.booking.courseDays,
      list: students.filter(hasCourse),
      open: (s) => set.setCourse(s.id),
    },
    trial: {
      title: t.trialDate.action,
      list: own.filter((s) => canPickTrialDate(s.status)),
      open: (s) => set.setTrialFor({ id: s.id, name: s.name, code: s.code }),
    },
  };
}

/** The picker closes, then the chosen action opens for the child. */
export function chooseChild(
  state: SalesFamilyState,
  chosen: ChoiceEntry | null,
  child: SalesFamilyStudent,
) {
  state.setChoosing(null);
  chosen?.open(child);
}
