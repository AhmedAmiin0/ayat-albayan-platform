import type { LastDayState } from '../last-day';
import type { StaffPaperKind } from '../paper-kinds';

export type PaperKindRule = Pick<
  StaffPaperKind,
  'id' | 'name' | 'audience' | 'required' | 'remind_days' | 'active'
>;

/** A paper that is neither deleted nor replaced. */
export interface HeldPaper {
  kind_id: string;
  valid_until: string | null;
}

/** What decides which kinds are meant for a person; the caller works both out. */
export interface PaperOwner {
  is_teacher: boolean;
  is_abroad: boolean;
}

export interface PapersInput {
  kinds: readonly PaperKindRule[];
  papers: readonly HeldPaper[];
  owner: PaperOwner;
}

/** How a kind stands by its longest running paper; Infinity days without a last day. */
export interface DatedPaper {
  kind: string;
  state: LastDayState;
  days_left: number;
}
