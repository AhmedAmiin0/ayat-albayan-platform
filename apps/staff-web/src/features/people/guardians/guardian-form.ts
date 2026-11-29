import { guardianUpdateSchema, type GuardianUpdate } from '@ab/shared';
import type { LeadSource } from '@ab/catalog';
import { phoneError, requiredError } from '@/features/people/students';
import { t } from '@ab/web-kit';
import type { GuardianDetail } from '@ab/shared';

/** Inputs hold strings; '' means not set. */
export interface GuardianValues {
  name: string;
  phone: string;
  country: string;
  source: LeadSource | '';
  notes: string;
}

export type GuardianErrors = Partial<Record<keyof GuardianValues, string>>;
export type GuardianPatchResult =
  | { ok: true; patch: GuardianUpdate }
  | { ok: false; errors: GuardianErrors };

export function guardianValues(g: GuardianDetail): GuardianValues {
  return {
    name: g.name,
    phone: g.phone_e164,
    country: g.country ?? '',
    source: g.source ?? '',
    notes: g.notes ?? '',
  };
}

const orNull = (v: string) => (v.trim() ? v.trim() : null);

const fieldErrors = (v: GuardianValues): GuardianErrors => {
  const name = requiredError(v.name);
  const phone = phoneError(v.phone);
  return { ...(name ? { name } : {}), ...(phone ? { phone } : {}) };
};

const hasErrors = (errors: GuardianErrors) => Object.keys(errors).length > 0;

/** Values → PATCH /guardians/:id, validated with the API's schema (phone → E.164). */
export function guardianPatch(v: GuardianValues): GuardianPatchResult {
  const errors = fieldErrors(v);
  if (hasErrors(errors)) return { ok: false, errors };
  const parsed = guardianUpdateSchema.safeParse({
    name: v.name.trim(),
    phone_e164: v.phone,
    country: orNull(v.country),
    source: v.source || null,
    notes: orNull(v.notes),
  });
  if (parsed.success) return { ok: true, patch: parsed.data };
  return { ok: false, errors: { notes: t.common.error } };
}
