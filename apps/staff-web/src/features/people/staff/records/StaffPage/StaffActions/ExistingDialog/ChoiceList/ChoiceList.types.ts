import type { StaffCandidate } from '@ab/shared';

export interface ChoiceListProps {
  people: readonly StaffCandidate[];
  /** There are more than one request holds. */
  hasMore: boolean;
  isAll: boolean;
  isChosen: (key: string) => boolean;
  onToggle: (key: string) => void;
  onToggleAll: () => void;
}
