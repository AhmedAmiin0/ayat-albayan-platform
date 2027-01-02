import type { StaffContract } from '@ab/shared';

export interface ContractBlockProps {
  contract: StaffContract;
  /** The first one is the card's own contract, any other is the one that follows it. */
  place: 'now' | 'next';
  /** null: nothing here is changed. */
  onEdit: ((contract: StaffContract) => void) | null;
}
