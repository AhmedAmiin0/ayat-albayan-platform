import { accountMessage } from '@/features/people/account';
import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/web-kit';

const OWN: Record<string, string | undefined> = t.staffPhoto.errors;
const FILE_CODES = new Set(['avatar_type', 'avatar_too_large', 'avatar_path']);

export function photoErrorText(error: unknown): string {
  const code = apiErrorCode(error) ?? '';
  if (FILE_CODES.has(code)) return accountMessage(code);
  return OWN[code] ?? t.staffPhoto.errors.generic;
}
