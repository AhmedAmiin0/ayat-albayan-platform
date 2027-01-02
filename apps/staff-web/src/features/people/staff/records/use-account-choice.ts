import type { StaffCandidate } from '@ab/shared';
import { samePersonIn } from './candidates';
import { useStaffCandidates } from './use-staff-candidates';

/** How the save of the form stands. */
interface Save {
  isPending: boolean;
  isSuccess: boolean;
}

/**
 * The accounts one form chooses from. Whoever is chosen may leave the list while the form is open,
 * because somebody else made a file for them; its own save takes them off the list too, and that
 * is not somebody else. Not `enabled`, nobody may be chosen, so nobody is.
 */
export function useAccountChoice(enabled: boolean, save: Save) {
  const accounts = useStaffCandidates(enabled);
  const isSent = save.isPending || save.isSuccess;
  /** The chosen one as the list has them now; undefined for nobody and for whoever left it. */
  const accountOf = (who: StaffCandidate | null): StaffCandidate | undefined => {
    if (who === null || !enabled) return undefined;
    return samePersonIn(accounts.people, who) ?? (isSent ? who : undefined);
  };
  const isGone = (who: StaffCandidate | null) =>
    enabled && who !== null && accountOf(who) === undefined;
  return { ...accounts, accountOf, isGone };
}
