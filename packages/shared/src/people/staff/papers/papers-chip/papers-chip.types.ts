import type { LastDayState } from '../last-day';
import type { PaperKindNames, StaffPaperKind } from '../paper-kinds';
import type { EndingContract, HeldPaper } from '../paper-state';

export type PaperKindRule = Pick<
  StaffPaperKind,
  | 'id'
  | 'key'
  | 'name_ar'
  | 'name_en'
  | 'audience'
  | 'required'
  | 'remind_days'
  | 'keep_months'
  | 'active'
>;

/** What decides which kinds are meant for a person. */
export interface PaperOwner {
  is_teacher: boolean;
  /** null: nobody said yet, so no paper is missing because of it. */
  lives_abroad: boolean | null;
  /** The last day of work; from the day after it nothing is asked for. */
  ended_on: string | null;
}

export interface PapersInput {
  kinds: readonly PaperKindRule[];
  papers: readonly HeldPaper[];
  /** The person's contracts: a contract paper ends with its own. */
  contracts: readonly EndingContract[];
  owner: PaperOwner;
}

export interface PapersChipInput extends PapersInput {
  /** The kind of each paper a newer one took the place of: those are kept, and deleted, too. */
  replaced: readonly string[];
}

/** How a kind stands by its longest running paper; Infinity days without a last day. */
export interface DatedPaper {
  kind: PaperKindNames;
  state: LastDayState;
  days_left: number;
}
