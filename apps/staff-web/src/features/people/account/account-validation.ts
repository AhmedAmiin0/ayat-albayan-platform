import { normalizePhone } from '@ab/core';
import { t } from '@ab/web-kit';
import type { AccountErrors } from './errors';

// The API checks the same again.

const E = t.account.errors;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const required = (password: string): AccountErrors =>
  password === '' ? { current_password: E.password_required } : {};

/** The number to send: E.164, null when blank (removes it), undefined when it does not parse. */
export function phoneValue(phone: string): string | null | undefined {
  if (phone.trim() === '') return null;
  const r = normalizePhone(phone);
  return r.ok ? r.e164 : undefined;
}

/** R-ACC-02: a valid number (or blank to remove it) and the current password. */
export function phoneErrors(input: { phone: string; password: string }): AccountErrors {
  const out = required(input.password);
  return phoneValue(input.phone) === undefined ? { phone_e164: E.invalid_phone, ...out } : out;
}

/** R-ACC-03: a well-formed email and the current password. */
export function emailErrors(input: { email: string; password: string }): AccountErrors {
  const email = input.email.trim();
  const out = required(input.password);
  return EMAIL.test(email) && email.length <= 254 ? out : { email: E.invalid_email, ...out };
}
