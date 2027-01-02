import type { StaffContract, StaffFile } from '@ab/shared';

export interface ContractCardProps {
  person: StaffFile;
  /** Newest first, as the server sent them. */
  contracts: readonly StaffContract[];
}
