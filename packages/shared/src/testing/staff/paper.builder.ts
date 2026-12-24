import type { StaffPaper } from '../../people/staff';
import { aPaperKind } from './paper-kind.builder';

const { id, name } = aPaperKind('identity').build();

const IDENTITY: StaffPaper = {
  id: 'f2000000-0000-4000-8000-000000000001',
  kind: { id, name },
  valid_until: null,
  state: 'valid',
  days_left: null,
  mime: 'application/pdf',
  size: 120_000,
  added_at: '2026-12-01T08:00:00.000Z',
};

interface PaperBuilder {
  named: (id: string) => PaperBuilder;
  of: (kind: StaffPaper['kind']) => PaperBuilder;
  /** Runs to this day, `days` from now; inside its reminder days unless `valid` follows. */
  until: (day: string, days: number) => PaperBuilder;
  valid: () => PaperBuilder;
  ended: (day: string, daysAgo: number) => PaperBuilder;
  build: () => StaffPaper;
}

/** An identity paper without a last day: `aPaper().until('2027-01-03', 12).build()`. */
export function aPaper(row: StaffPaper = IDENTITY): PaperBuilder {
  return {
    named: (paperId) => aPaper({ ...row, id: paperId }),
    of: (kind) => aPaper({ ...row, kind: { id: kind.id, name: kind.name } }),
    until: (valid_until, days_left) => aPaper({ ...row, valid_until, days_left, state: 'ending' }),
    valid: () => aPaper({ ...row, state: 'valid' }),
    ended: (valid_until, daysAgo) =>
      aPaper({ ...row, valid_until, days_left: -daysAgo, state: 'ended' }),
    build: () => row,
  };
}
