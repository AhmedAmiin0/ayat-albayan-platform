import type { StaffRow } from '@ab/shared';
import { t } from '@ab/web-kit';

const S = t.hr.staff;

/** How the work is paid, else the kind of contract, else that there is none. */
export function workText({ contract }: StaffRow): string {
  if (!contract) return t.hr.list.noContract;
  return contract.paid_by === null ? S.contractKinds[contract.kind] : S.paidBy[contract.paid_by];
}

/** Which of the columns the server filled for this caller; the others are not drawn. */
export const sentIn = (rows: readonly StaffRow[]) => {
  const papers = rows.some((row) => row.papers !== undefined);
  const marks = rows.some((row) => row.away_today !== undefined || row.ended_on !== null);
  return {
    work: rows.some((row) => row.contract !== undefined),
    papers,
    state: papers || marks,
  };
};
