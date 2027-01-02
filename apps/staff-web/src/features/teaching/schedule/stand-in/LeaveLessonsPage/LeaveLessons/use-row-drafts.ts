import type { CoverRow, LeaveChoice } from '@ab/shared';
import { useState } from 'react';
import type {
  RowDraft,
  RowDrafts,
  StandInPerson,
} from '@/features/teaching/schedule/stand-in/decisions';

const without = (drafts: RowDrafts, ids: readonly string[]): RowDrafts =>
  Object.fromEntries(Object.entries(drafts).filter(([id]) => !ids.includes(id)));

/** What was changed by hand, lesson by lesson; it lives only as long as the page. */
export function useRowDrafts() {
  const [drafts, setDrafts] = useState<RowDrafts>({});
  const change = (row: CoverRow, next: (was: RowDraft | undefined) => RowDraft) =>
    setDrafts((all) => ({ ...all, [row.lesson.id]: next(all[row.lesson.id]) }));
  return {
    drafts,
    choose: (row: CoverRow, choice: LeaveChoice) => change(row, (was) => ({ ...was, choice })),
    pick: (row: CoverRow, person: StandInPerson) =>
      change(row, () => ({ choice: 'stand_in', person })),
    forget: (ids: readonly string[]) => setDrafts((all) => without(all, ids)),
  };
}
