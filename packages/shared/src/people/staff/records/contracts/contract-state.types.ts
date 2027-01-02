import type { ContractState, StaffContract } from './contracts.schemas';

export type ContractDays = Pick<StaffContract, 'from_day' | 'until_day'>;

export interface ContractStanding {
  state: ContractState;
  days_left: number | null;
}
