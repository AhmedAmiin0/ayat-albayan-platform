import type { ContractKind, ContractPaidBy, StaffContract } from '../../people/staff';

const OPEN: StaffContract = {
  id: 'f1000000-0000-4000-8000-000000000001',
  kind: 'open',
  paid_by: null,
  from_day: '2026-01-04',
  until_day: null,
  trial_until: null,
  notice_days: null,
  registered_no: null,
  registered_on: null,
  state: 'valid',
  days_left: null,
};

interface ContractBuilder {
  named: (id: string) => ContractBuilder;
  kind: (kind: ContractKind) => ContractBuilder;
  paidBy: (unit: ContractPaidBy) => ContractBuilder;
  fixed: (from: string, until: string) => ContractBuilder;
  upcoming: (from: string) => ContractBuilder;
  endingIn: (days: number) => ContractBuilder;
  ended: (daysAgo: number) => ContractBuilder;
  build: () => StaffContract;
}

/** An open contract from January 2026: `aContract().fixed(from, until).endingIn(12).build()`. */
export function aContract(row: StaffContract = OPEN): ContractBuilder {
  return {
    named: (id) => aContract({ ...row, id }),
    kind: (kind) => aContract({ ...row, kind }),
    paidBy: (paid_by) => aContract({ ...row, paid_by }),
    fixed: (from_day, until_day) => aContract({ ...row, kind: 'fixed', from_day, until_day }),
    upcoming: (from_day) => aContract({ ...row, from_day, state: 'upcoming', days_left: null }),
    endingIn: (days_left) => aContract({ ...row, state: 'ending', days_left }),
    ended: (daysAgo) => aContract({ ...row, state: 'ended', days_left: -daysAgo }),
    build: () => row,
  };
}
