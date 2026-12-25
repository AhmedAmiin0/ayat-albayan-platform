import type { StaffContract } from '@ab/shared';

export interface PastContractsProps {
  /** Newest first. */
  contracts: readonly StaffContract[];
  /** null: this caller only reads. */
  onEdit: ((contract: StaffContract) => void) | null;
  onClose: () => void;
}
