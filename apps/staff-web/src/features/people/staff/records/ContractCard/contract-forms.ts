import type { ContractKind, StaffContract } from '@ab/shared';
import { t } from '@ab/web-kit';
import { addCalendarDays } from '@ab/time';
import type { ContractForm } from './ContractDialog';

const C = t.hr.file.contract;

const EMPTY: ContractForm['start'] = {
  kind: 'open',
  from_day: '',
  until_day: '',
  trial_until: '',
  paid_by: '',
  notice_days: '',
  registered_no: '',
  registered_on: '',
};

/** A stored value as its field shows it. */
const typed = (value: string | number | null): string => value?.toString() ?? '';

export const editForm = (contract: StaffContract): ContractForm => ({
  title: C.edit,
  contract,
  start: {
    kind: contract.kind,
    from_day: contract.from_day,
    until_day: typed(contract.until_day),
    trial_until: typed(contract.trial_until),
    paid_by: typed(contract.paid_by),
    notice_days: typed(contract.notice_days),
    registered_no: typed(contract.registered_no),
    registered_on: typed(contract.registered_on),
  },
});

/** What follows a contract; a trial is followed by the contract it was a trial for. */
const NEXT_KIND: Readonly<Record<ContractKind, ContractKind>> = {
  open: 'open',
  fixed: 'fixed',
  trial: 'open',
};

function renewal(running: StaffContract, lastDay: string): ContractForm {
  const { kind, paid_by, notice_days } = editForm(running).start;
  const from_day = addCalendarDays(lastDay, 1);
  return {
    title: C.renew,
    contract: null,
    start: { ...EMPTY, kind: NEXT_KIND[kind], paid_by, notice_days, from_day },
  };
}

const newForm = (note?: string): ContractForm => ({
  title: C.add,
  contract: null,
  start: EMPTY,
  note,
});

/**
 * The contracts that count now, and the form the card offers next: a renewal from the day after
 * the last contract, or a new one when there is no such day to start from.
 */
export function contractPlan(contracts: readonly StaffContract[]) {
  const past = contracts.filter(({ state }) => state === 'ended');
  const [last, ...earlier] = contracts.filter(({ state }) => state !== 'ended');
  if (last === undefined) return { past, current: [], next: newForm() };
  const lastDay = last.state === 'upcoming' ? null : last.until_day;
  const openNote = last.state === 'upcoming' ? C.form.openNext : C.form.openNow;
  const note = last.until_day === null ? openNote : undefined;
  return {
    past,
    current: [...earlier.toReversed(), last],
    next: lastDay === null ? newForm(note) : renewal(last, lastDay),
  };
}
