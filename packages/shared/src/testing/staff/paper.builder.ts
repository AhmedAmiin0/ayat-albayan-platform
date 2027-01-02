import type { StaffContract, StaffPaper } from '../../people/staff';
import { aPaperKind } from './paper-kind.builder';

const refOf = ({ id, key, name_ar, name_en }: StaffPaper['kind']): StaffPaper['kind'] => ({
  id,
  key,
  name_ar,
  name_en,
});

const IDENTITY: StaffPaper = {
  id: 'f2000000-0000-4000-8000-000000000001',
  kind: refOf(aPaperKind('identity').build()),
  title: null,
  contract_id: null,
  valid_until: null,
  state: 'valid',
  days_left: null,
  mime: 'application/pdf',
  size: 120_000,
  added_at: '2026-12-01T08:00:00.000Z',
  backed_up: false,
};

interface PaperBuilder {
  named: (id: string) => PaperBuilder;
  titled: (title: string) => PaperBuilder;
  of: (kind: StaffPaper['kind']) => PaperBuilder;
  /** The paper of this contract: it has the contract's last day and state. */
  forContract: (contract: StaffContract) => PaperBuilder;
  /** Runs to this day, `days` from now; inside its reminder days unless `valid` follows. */
  until: (day: string, days: number) => PaperBuilder;
  valid: () => PaperBuilder;
  /** Sent by the person, not accepted yet. */
  waiting: () => PaperBuilder;
  ended: (day: string, daysAgo: number) => PaperBuilder;
  /** A copy of the file is on Google Drive. */
  backedUp: () => PaperBuilder;
  /** As the person's own answer has it: nothing about copies. */
  own: () => PaperBuilder;
  build: () => StaffPaper;
}

const withoutCopy = ({ backed_up: _, ...paper }: StaffPaper): StaffPaper => paper;

/** An identity paper without a last day: `aPaper().until('2027-01-03', 12).build()`. */
export function aPaper(row: StaffPaper = IDENTITY): PaperBuilder {
  return {
    named: (paperId) => aPaper({ ...row, id: paperId }),
    titled: (title) => aPaper({ ...row, title }),
    of: (kind) => aPaper({ ...row, kind: refOf(kind) }),
    forContract: ({ id, until_day, state, days_left }) =>
      aPaper({
        ...row,
        kind: refOf(aPaperKind('contract').build()),
        contract_id: id,
        valid_until: until_day,
        state: state === 'upcoming' ? 'valid' : state,
        days_left,
      }),
    until: (valid_until, days_left) => aPaper({ ...row, valid_until, days_left, state: 'ending' }),
    valid: () => aPaper({ ...row, state: 'valid' }),
    waiting: () => aPaper({ ...row, state: 'waiting', days_left: null }),
    ended: (valid_until, daysAgo) =>
      aPaper({ ...row, valid_until, days_left: -daysAgo, state: 'ended' }),
    backedUp: () => aPaper({ ...row, backed_up: true }),
    own: () => aPaper(withoutCopy(row)),
    build: () => row,
  };
}
