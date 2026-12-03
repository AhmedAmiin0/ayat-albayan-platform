/**
 * Only the academy's Google account may connect: an email must be read, and once an account was
 * connected the new grant must be the same account.
 */
export function isAcademyAccount(email: string | null, before: string | null): email is string {
  return Boolean(email) && (!before || email === before);
}
