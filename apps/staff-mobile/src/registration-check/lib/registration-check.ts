import { registrationCheckCalls } from '@ab/client-core';
import { REGISTRATION_NAME_MIN, searchChars } from '@ab/shared';
import { normalizePhone } from '@ab/core';
import type { RegistrationCheckBy, RegistrationCheckQuery } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { ApiError, t, call } from '@ab/mobile-kit';
import { salesKeys } from '@/core/lib/keys';
import { refusalBodySchema } from '@/core/lib/http/refusal-body.schemas';

// The registration check (docs/16 row 23): is this family / child already a student?
// GET /sales/registration-check by the guardian's phone (E.164) or a name / code. The checks the
// API makes (one_of, invalid_phone, query_too_short) run here first so a short name never leaves
// the phone.

export type CheckErrorCode = keyof typeof t.registrationCheck.error;
type SearchResult =
  | { search: RegistrationCheckQuery; error?: undefined }
  | { error: CheckErrorCode; search?: undefined };

/** What she typed as the API's query, or the reason it is not one yet. */
export function searchOf(by: RegistrationCheckBy, text: string): SearchResult {
  const value = text.trim();
  if (value === '') return { error: 'one_of' };
  if (by === 'name')
    return searchChars(value) < REGISTRATION_NAME_MIN
      ? { error: 'query_too_short' }
      : { search: { by, q: value } };
  const phone = normalizePhone(value);
  return phone.ok ? { search: { by, phone: phone.e164 } } : { error: 'invalid_phone' };
}

const registration = registrationCheckCalls(call);

const queryOf = (search: RegistrationCheckQuery) =>
  search.by === 'phone' ? { phone: search.phone } : { q: search.q };

const known = (code: string | undefined): code is CheckErrorCode =>
  code !== undefined && Object.prototype.hasOwnProperty.call(t.registrationCheck.error, code);

/** The API's `{ code }` or a `validation_failed` issue in her words; anything else is generic. */
export function checkErrorText(error: unknown): string {
  const body = refusalBodySchema.safeParse(error instanceof ApiError ? error.body : null).data;
  const code = body?.code;
  const issue = body?.issues.map((i) => i?.message).find(known);
  const key = known(code) ? code : issue;
  return t.registrationCheck.error[key ?? 'generic'];
}

/** The answer for the submitted search; nothing is fetched until there is one. */
export function useRegistrationCheck(search: RegistrationCheckQuery | null) {
  return useQuery({
    queryKey: salesKeys.registrationCheck(search),
    queryFn: () => registration.check(search ? queryOf(search) : {}),
    enabled: search !== null,
    staleTime: 0,
  });
}
