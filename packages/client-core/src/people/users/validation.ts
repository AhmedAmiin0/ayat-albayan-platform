import { DEFAULT_PASSWORD_MIN, needsExistingRecord, passwordProblem } from '@ab/shared';
import { normalizePhone } from '@ab/core';
import type { CreateForm } from './create-form';
import type { EditForm } from './edit-form';

/** The app's `t.users.validation` and `t.common.phoneErrors` (each app injects its own `t`). */
export interface UserCheckText {
  validation: {
    email: string;
    name: string;
    passwordBlank: string;
    passwordShort: string;
    passwordLong: string;
    teacherName: string;
    linkRequired: string;
  };
  phoneErrors: { not_a_number: string; invalid_length: string; missing_country_code: string };
}

export type FieldKey = 'email' | 'full_name' | 'phone' | 'password' | 'linked' | 'teacher_name';
export type FormErrors = Partial<Record<FieldKey, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Check = readonly [FieldKey, string | undefined];

const longEnough = (v: string, min: number): boolean => v.trim().length >= min;
const fits = (v: string, min: number, max: number): boolean =>
  longEnough(v, min) && v.trim().length <= max;
const okEmail = (v: string): boolean => EMAIL.test(v.trim()) && fits(v, 0, 254);

interface UserChecks {
  emailError: (v: string) => string | undefined;
  nameError: (v: string) => string | undefined;
  phoneError: (v: string) => string | undefined;
  passwordError: (v: string, min?: number) => string | undefined;
  createErrors: (f: CreateForm) => FormErrors;
  editErrors: (f: EditForm) => FormErrors;
}

/** Messages are read on every call so they follow the app's current language. */
export function userChecks(text: () => UserCheckText): UserChecks {
  const V = () => text().validation;
  const emailError = (v: string): string | undefined => (okEmail(v) ? undefined : V().email);
  const nameError = (v: string): string | undefined => (fits(v, 2, 120) ? undefined : V().name);

  /** Blank is fine (optional); otherwise the shared normaliser decides. */
  function phoneError(v: string): string | undefined {
    if (v.trim() === '') return undefined;
    const r = normalizePhone(v);
    return r.ok
      ? undefined
      : text().phoneErrors[r.reason === 'empty' ? 'invalid_length' : r.reason];
  }

  /** A typed password against the API's minimum (shared rule). */
  function passwordError(v: string, min: number = DEFAULT_PASSWORD_MIN): string | undefined {
    const problem = passwordProblem(v, min);
    if (!problem) return undefined;
    if (problem === 'blank') return V().passwordBlank;
    return problem === 'too_short'
      ? V().passwordShort.replace('{n}', String(min))
      : V().passwordLong;
  }

  function newTeacherErrors(f: CreateForm): FormErrors {
    return longEnough(f.newTeacher.display_name_ar, 2) ? {} : { teacher_name: V().teacherName };
  }

  function existingRecordErrors(f: CreateForm): FormErrors {
    const needs = needsExistingRecord(f.role) || f.role === 'teacher';
    return needs && !f.linked ? { linked: V().linkRequired } : {};
  }

  function linkErrors(f: CreateForm): FormErrors {
    const newTeacher = f.role === 'teacher' && f.teacherMode === 'new';
    return newTeacher ? newTeacherErrors(f) : existingRecordErrors(f);
  }

  function collect(out: FormErrors, checks: readonly Check[]): FormErrors {
    for (const [key, message] of checks) if (message) out[key] = message;
    return out;
  }

  const createErrors = (f: CreateForm): FormErrors =>
    collect({ ...linkErrors(f) }, [
      ['email', emailError(f.email)],
      ['full_name', nameError(f.full_name)],
      ['phone', phoneError(f.phone)],
      ['password', f.credential === 'set' ? passwordError(f.password) : undefined],
    ]);

  const editErrors = (f: EditForm): FormErrors =>
    collect({}, [
      ['email', emailError(f.email)],
      ['full_name', nameError(f.full_name)],
      ['phone', phoneError(f.phone)],
    ]);

  return { emailError, nameError, phoneError, passwordError, createErrors, editErrors };
}
