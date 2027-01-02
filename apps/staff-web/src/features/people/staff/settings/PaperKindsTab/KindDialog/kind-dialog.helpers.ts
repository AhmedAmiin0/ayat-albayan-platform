import { asciiDigits, toApiIssues, type ApiIssue } from '@ab/core';
import {
  PAPER_AUDIENCES,
  staffPaperKindCreateSchema,
  type StaffPaperKind,
  type StaffPaperKindCreate,
  type StaffPaperKindPatch,
} from '@ab/shared';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { changedFields, HR_ERROR_TEXT } from '@/features/people/staff/api';
import type { KindValues } from './KindDialog.types';

const K = t.hr.paperKinds;
const D = K.dialog;

/** The two typed numbers are refused in their own words, under their own field. */
const TYPED: Readonly<Partial<Record<string, string>>> = {
  remind_days: D.remindError,
  keep_months: D.keepError,
};
export const KIND_MESSAGES = { ...HR_ERROR_TEXT, ...TYPED };

/** The typed fields before and after the audience. */
export const NAME_FIELDS = [
  { name: 'name_ar', label: D.nameAr, dir: 'rtl', maxLength: 60, required: true },
  { name: 'name_en', label: D.nameEn, hint: D.nameEnHint, dir: 'ltr', maxLength: 60 },
] as const;
export const NUMBER_FIELDS = [
  { name: 'remind_days', label: D.remind, hint: D.remindHint },
  { name: 'keep_months', label: D.keep, hint: K.keepNote, inputMode: 'numeric' },
] as const;

const REQUIRED = { name: 'required', label: D.required, hint: D.requiredHint } as const;
const ACTIVE = { name: 'active', label: D.active, hint: D.activeHint } as const;

/** A new kind starts in use, so only an existing one can be switched off. */
export const checksOf = (kind: StaffPaperKind | null) =>
  kind === null ? [REQUIRED] : [REQUIRED, ACTIVE];

export const AUDIENCES = PAPER_AUDIENCES.map((value) => ({
  value,
  label: t.hr.papers.audiences[value],
}));

const NEW: KindValues = {
  name_ar: '',
  name_en: '',
  audience: 'everyone',
  required: false,
  remind_days: '',
  keep_months: '',
  active: true,
};

export const startOf = (kind: StaffPaperKind | null): KindValues =>
  kind === null
    ? NEW
    : {
        ...kind,
        name_en: kind.name_en ?? '',
        remind_days: kind.remind_days.join(t.common.listSeparator),
        keep_months: kind.keep_months?.toString() ?? '',
      };

const numbersOf = (typed: string): number[] =>
  asciiDigits(typed)
    .split(/[\s,،]+/)
    .filter((part) => part !== '')
    .map(Number);

/** One whole number: «1 2» is none, so the schema refuses it. */
const monthsOf = (typed: string): number | null =>
  typed.trim() === '' ? null : Number(asciiDigits(typed.trim()));

export const bodyOf = (v: KindValues): StaffPaperKindCreate => ({
  name_ar: v.name_ar,
  name_en: v.name_en.trim() || null,
  audience: v.audience,
  required: v.required,
  remind_days: numbersOf(v.remind_days),
  keep_months: monthsOf(v.keep_months),
});

const inOwnWords = (issue: ApiIssue): ApiIssue => {
  const field = issue.path.split('.', 1)[0] ?? '';
  return TYPED[field] === undefined ? issue : { path: field, message: field };
};

/** Every field at once, so nobody corrects one only to be told of the next. */
export function kindIssues(values: KindValues): ApiIssue[] {
  const parsed = staffPaperKindCreateSchema.safeParse(bodyOf(values));
  return toApiIssues(parsed.error?.issues ?? []).map(inOwnWords);
}

const editSchema = staffPaperKindCreateSchema.extend({ active: z.boolean() }).partial();

export const kindPatch = (next: object, kind: StaffPaperKind): StaffPaperKindPatch =>
  editSchema.parse(changedFields(next, kind));
