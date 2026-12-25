import {
  contractPaidBySchema,
  CONTRACT_KINDS,
  CONTRACT_PAID_BY,
  staffContractPatchSchema,
  type StaffContract,
  type StaffContractCreate,
  type StaffContractPatch,
} from '@ab/shared';
import { asciiDigits } from '@ab/core';
import { t } from '@ab/web-kit';
import { changedFields, HR_ERROR_TEXT } from '@/features/people/staff/api';
import { textOf } from '@/features/people/staff/records/person-fields';
import type { ContractValues } from './ContractDialog.types';

const F = t.hr.file.contract.form;
const C = t.hr.file.contract;
const S = t.hr.staff;

/** For the dialog and for every field, which says its own issue. */
export const TEXTS = { messages: { ...HR_ERROR_TEXT, notice_days: F.noticeError } };

export const KINDS = CONTRACT_KINDS.map((value) => ({ value, label: S.contractKinds[value] }));
export const PAID_BY = {
  label: F.paidBy,
  options: [
    { value: '', label: t.common.unset },
    ...CONTRACT_PAID_BY.map((value) => ({ value, label: S.paidBy[value] })),
  ],
};

const DAY = { type: 'date', dir: 'ltr' } as const;
export const FIRST_DAY = { ...DAY, label: F.from, required: true };
/** A contract for a fixed time needs its last day; the others may have one. */
export const lastDayField = ({ kind }: ContractValues) =>
  kind === 'fixed'
    ? { ...DAY, label: F.until, required: true }
    : { ...DAY, label: F.until, hint: F.optional };
export const TRIAL_FIELD = { ...DAY, label: F.trialUntil, hint: F.optional };
export const REST_FIELDS = [
  { name: 'notice_days', label: F.notice, inputMode: 'numeric', dir: 'ltr' },
  { name: 'registered_no', label: C.registeredNo, maxLength: 60, dir: 'ltr' },
  { ...DAY, name: 'registered_on', label: C.registeredOn },
] as const;

const WHOLE = /^\d{0,3}$/;
const noticeOf = (typed: string): string => asciiDigits(typed).trim();
const MOST_DAYS = 365;

interface Rule {
  issue: { path: string; message: string; code?: string };
  isBroken: (v: ContractValues) => boolean;
}
const RULES: readonly Rule[] = [
  {
    issue: { path: 'from_day', message: 'required', code: 'invalid_type' },
    isBroken: ({ from_day }) => from_day === '',
  },
  {
    issue: { path: 'until_day', message: 'until_day_required' },
    isBroken: ({ kind, until_day }) => kind === 'fixed' && until_day === '',
  },
  {
    issue: { path: 'notice_days', message: 'notice_days' },
    isBroken: ({ notice_days }) =>
      !WHOLE.test(noticeOf(notice_days)) || Number(noticeOf(notice_days)) > MOST_DAYS,
  },
];
/** All of them at once, so nobody corrects one field only to be told of the next. */
export const contractIssues = (values: ContractValues) =>
  RULES.filter(({ isBroken }) => isBroken(values)).map(({ issue }) => issue);

export const bodyOf = (v: ContractValues): StaffContractCreate => ({
  kind: v.kind,
  paid_by: contractPaidBySchema.nullable().catch(null).parse(v.paid_by),
  from_day: v.from_day,
  until_day: textOf(v.until_day),
  trial_until: textOf(v.trial_until),
  notice_days: noticeOf(v.notice_days) === '' ? null : Number(noticeOf(v.notice_days)),
  registered_no: textOf(v.registered_no),
  registered_on: textOf(v.registered_on),
});

/** null: nothing was changed, and an empty change is refused. */
export function contractPatch(
  next: StaffContractCreate,
  stored: StaffContract,
): StaffContractPatch | null {
  const changes = changedFields(next, stored);
  return Object.keys(changes).length === 0 ? null : staffContractPatchSchema.parse(changes);
}
