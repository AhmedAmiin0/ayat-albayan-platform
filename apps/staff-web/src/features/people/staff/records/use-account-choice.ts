import type { StaffCandidate } from '@ab/shared';
import { isSamePerson } from './candidates';
import { useStaffCandidates } from './use-staff-candidates';

/** How the save of the form stands. */
interface Save {
  isPending: boolean;
  isSuccess: boolean;
}

/**
 * The accounts one form chooses from. Whoever is chosen may leave the list while the form is open,
 * because somebody else made a file for them; its own save takes them off the list too, and that
 * is not somebody else.
 */
export function useAccountChoice(enabled: boolean, save: Save) {
  const accounts = useStaffCandidates(enabled);
  const isSent = save.isPending || save.isSuccess;
  /** The chosen one as the list has them now; undefined for nobody and for whoever left it. */
  const accountOf = (who: StaffCandidate | null): StaffCandidate | undefined => {
    if (who === null) return undefined;
    return accounts.people.find((one) => isSamePerson(one, who)) ?? (isSent ? who : undefined);
  };
  const isGone = (who: StaffCandidate | null) => who !== null && accountOf(who) === undefined;
  return { ...accounts, accountOf, isGone };
}
