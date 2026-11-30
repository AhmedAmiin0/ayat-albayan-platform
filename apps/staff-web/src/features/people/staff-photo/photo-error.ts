import { accountMessage } from '@/features/people/account';
import { ApiError, t } from '@ab/web-kit';
import { z } from 'zod';

const OWN: Record<string, string | undefined> = t.staffPhoto.errors;
const FILE_CODES = new Set(['avatar_type', 'avatar_too_large', 'avatar_path']);

const codedBody = z.object({ code: z.string() });

function codeOf(error: unknown): string {
  const parsed = error instanceof ApiError ? codedBody.safeParse(error.body) : null;
  return parsed?.success ? parsed.data.code : '';
}

export function photoErrorText(error: unknown): string {
  const code = codeOf(error);
  if (FILE_CODES.has(code)) return accountMessage(code);
  return OWN[code] ?? t.staffPhoto.errors.generic;
}
