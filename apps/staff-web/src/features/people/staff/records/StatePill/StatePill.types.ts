import type { ContractState, StaffPaperState } from '@ab/shared';

export interface StatePillProps {
  state: ContractState | StaffPaperState;
  /** The state in words, with the days left where the server counted them. */
  text: string;
}
