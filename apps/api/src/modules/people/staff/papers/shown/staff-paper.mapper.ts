import {
  isKindFor,
  isPastKeep,
  missingKinds,
  paperStanding,
  type AcademyClock,
  type PaperKindRef,
  type PaperKindRule,
  type StaffPaper,
  type StaffPapers,
} from '@ab/shared';
import type { StaffPaperRow } from '@/modules/people/staff/papers/store';
import type { StaffPersonRow } from '@/modules/people/staff/records';

const refOf = ({ id, key, name_ar, name_en }: PaperKindRef): PaperKindRef => ({
  ...{ id, key, name_ar, name_en },
});

const contractOf = ({ contract }: StaffPaperRow) => (contract === null ? [] : [contract]);

/** A paper as anybody may read it: how it stands today, and never where its file is. */
export function shownPaper(row: StaffPaperRow, clock: AcademyClock): StaffPaper {
  const { id, kind, title, contract_id, mime, size, created_at } = row;
  const ask = { paper: row, contracts: contractOf(row), remindDays: kind.remind_days };
  return {
    ...{ id, kind: refOf(kind), title, contract_id, mime, size, added_at: created_at },
    ...paperStanding(ask, clock),
  };
}

interface OfficeAsk {
  person: Pick<StaffPersonRow, 'ended_on'>;
  clock: AcademyClock;
  isCopied: (row: StaffPaperRow) => boolean;
}

/** With what a delete leaves, and that one is proposed: no key at all while it is not. */
export const officePaper = (
  row: StaffPaperRow,
  { person, clock, isCopied }: OfficeAsk,
): StaffPaper => ({
  ...shownPaper(row, clock),
  backed_up: isCopied(row),
  ...(isPastKeep(row.kind, person, clock) ? { past_keep: true } : {}),
});

interface HeldBy {
  person: StaffPersonRow;
  papers: readonly StaffPaperRow[];
  kinds: readonly PaperKindRule[];
}

/** The active kinds meant for the person; `missing` those with no accepted paper. */
export function askedKinds(held: HeldBy, clock: AcademyClock): StaffPapers['kinds'] {
  const { teacher_id, lives_abroad, ended_on } = held.person;
  const owner = { is_teacher: teacher_id !== null, lives_abroad, ended_on };
  const { kinds, papers } = held;
  const input = { kinds, papers, contracts: papers.flatMap(contractOf), owner };
  const missing = new Set(missingKinds(input, clock).map((kind) => kind.id));
  return kinds
    .filter((kind) => isKindFor(kind, owner))
    .map((kind) => ({ ...refOf(kind), missing: missing.has(kind.id) }));
}
