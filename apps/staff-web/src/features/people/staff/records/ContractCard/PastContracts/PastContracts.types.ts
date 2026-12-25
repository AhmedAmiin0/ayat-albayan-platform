import type { StaffContract } from '@ab/shared';

export interface PastContractsProps {
  /** Newest first. */
  contracts: readonly StaffContract[];
  onClose: () => void;
}
