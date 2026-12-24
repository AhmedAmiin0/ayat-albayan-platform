import type { StaffPaperState } from './paper-state.schemas';

/** A paper that is neither deleted nor replaced. */
export interface HeldPaper {
  kind_id: string;
  /** Only on a paper of the kind `contract`: it ends when its contract ends (docs/81 §3). */
  contract_id: string | null;
  valid_until: string | null;
  /** null while it waits for the office. */
  accepted_at: string | null;
}

export interface EndingContract {
  id: string;
  until_day: string | null;
}

export interface PaperStandingInput {
  paper: HeldPaper;
  /** The person's contracts. */
  contracts: readonly EndingContract[];
  /** The reminder days of the paper's kind. */
  remindDays: readonly number[];
}

export interface PaperStanding {
  /** The paper's last day, or its contract's. */
  valid_until: string | null;
  state: StaffPaperState;
  /** null without a last day, and while the paper waits. */
  days_left: number | null;
}
