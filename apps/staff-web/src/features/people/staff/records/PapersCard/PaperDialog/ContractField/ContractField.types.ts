import type { StaffContract } from '@ab/shared';

export interface ContractFieldProps {
  contracts: readonly StaffContract[];
  value: string;
  onChange: (value: string) => void;
}
