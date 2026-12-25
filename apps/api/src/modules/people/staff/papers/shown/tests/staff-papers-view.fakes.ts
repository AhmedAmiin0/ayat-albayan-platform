// The view of the papers over mocked reads (test-only), at nine in the morning of 22 December 2026.
import { vi } from 'vitest';
import type { DriveBackupCopies } from '@/modules/platform/drive-copies';
import { StaffPapersView } from '@/modules/people/staff/papers/shown/staff-papers-view';
import type { StaffPapersRepo } from '@/modules/people/staff/papers/store';
import {
  contractKind,
  ID,
  identity,
  paperRow,
  residence,
  ruleOf,
} from '@/modules/people/staff/papers/tests/staff-papers.rows';
import type { StaffClock, StaffKindsRepo } from '@/modules/people/staff/records';

const NOW = { now: new Date('2026-12-22T06:00:00Z'), tz: 'Asia/Riyadh' };

export function papersView() {
  const papers = {
    ofMember: vi.fn<StaffPapersRepo['ofMember']>(async () => []),
    replacedOf: vi.fn<StaffPapersRepo['replacedOf']>(async () => []),
    one: vi.fn<StaffPapersRepo['one']>(async () => null),
  };
  const kinds = {
    all: vi.fn<StaffKindsRepo['all']>(async () => [contractKind, identity, residence].map(ruleOf)),
  };
  const clock = { read: vi.fn<StaffClock['read']>(async () => NOW) };
  const copies = { ofPapers: vi.fn<DriveBackupCopies['ofPapers']>(async () => new Set()) };
  const view = new StaffPapersView(
    papers as unknown as StaffPapersRepo,
    kinds as unknown as StaffKindsRepo,
    clock as unknown as StaffClock,
    copies as unknown as DriveBackupCopies,
  );
  return { view, papers, kinds, copies };
}

/** The paper of a contract that ends on this day. */
export const contractPaper = (until_day: string | null) =>
  paperRow({
    ...{ kind_id: contractKind.id, kind: contractKind },
    ...{ contract_id: ID.contract, contract: { id: ID.contract, until_day } },
  });
