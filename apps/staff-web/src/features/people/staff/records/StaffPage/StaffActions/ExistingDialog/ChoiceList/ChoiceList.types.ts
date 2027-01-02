import type { StaffCandidate } from '@ab/shared';

export interface ChoiceListProps {
  people: readonly StaffCandidate[];
  /** There are more than one request holds. */
  hasMore: boolean;
  /** The box over the list; null when it would take nobody. */
  all: AllChoice | null;
  isChosen: (one: StaffCandidate) => boolean;
  onToggle: (key: string) => void;
}

interface AllChoice {
  isAll: boolean;
  /** The list also holds people it does not take. */
  hasOthers: boolean;
  onToggle: () => void;
}
