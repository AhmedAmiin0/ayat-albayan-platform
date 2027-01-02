import type { EndingContract, HeldPaper } from '../paper-state';
import type { PaperKindRule, PaperOwner } from '../papers-chip';

export interface RemindedContract extends EndingContract {
  from_day: string;
}

/** One person: every kind, the papers neither deleted nor replaced, and every contract. */
export interface RemindInput {
  kinds: readonly PaperKindRule[];
  papers: readonly (HeldPaper & { id: string })[];
  contracts: readonly RemindedContract[];
  owner: Pick<PaperOwner, 'ended_on'>;
}

export interface DueReminder {
  about: 'paper' | 'contract';
  /** The paper's or the contract's id. */
  id: string;
  last_day: string;
  /** Which reminder day it is, in days before the last one; 0 on the last day itself. */
  days: number;
  /** One notice a person for each paper or contract and reminder day. */
  key: string;
}
