import { counted } from '@ab/core';
import type { ContractState, StaffContract } from '@ab/shared';
import { t } from '@ab/web-kit';
import { dayText } from '@/features/people/staff/records/day-text';
import type { Fact } from '@/features/people/staff/records/FactList';

const C = t.hr.file.contract;
const S = t.hr.staff.contractStates;

const endingText = (days: number): string => (days === 0 ? C.endsToday : counted(C.endsIn, days));

const STATE_TEXT: Readonly<Record<ContractState, (daysLeft: number) => string>> = {
  upcoming: () => S.upcoming,
  valid: () => S.valid,
  ending: endingText,
  ended: () => S.ended,
};
export const stateText = ({ state, days_left }: StaffContract): string =>
  STATE_TEXT[state](days_left ?? 0);

/** A line only for what was written. */
function line<V>(label: string, value: V | null, say: (value: V) => string): Fact[] {
  return value === null ? [] : [{ label, value: say(value) }];
}
/** A number of an authority, which may hold letters. */
const numberLine = (label: string, value: string | null): Fact[] =>
  value === null ? [] : [{ label, value, ltr: true }];
const noticeText = (days: number): string => counted(t.hr.paperKinds.days, days);

/**
 * A contract in lines. How it is paid is not among them: the amount is for the pay part, and the
 * unit alone would read as if it were missing.
 */
export const contractFacts = (contract: StaffContract): Fact[] => [
  { label: C.kind, value: t.hr.staff.contractKinds[contract.kind] },
  { label: C.from, value: dayText(contract.from_day) },
  {
    label: C.until,
    value: contract.until_day === null ? C.openEnd : dayText(contract.until_day),
  },
  ...line(C.trialUntil, contract.trial_until, dayText),
  ...line(C.notice, contract.notice_days, noticeText),
  ...numberLine(C.registeredNo, contract.registered_no),
  ...line(C.registeredOn, contract.registered_on, dayText),
];
