import { NUMBER_ERRORS, type NumberError } from '@ab/shared';
import { ApiError, t } from '@ab/web-kit';
import { z } from 'zod';

const numberErrorBody = z.object({ message: z.enum(NUMBER_ERRORS) });

/** The 409 code the numbers API answers (`{ message: 'phone_taken' }`), when it is one of ours. */
export function numberErrorCode(error: unknown): NumberError | null {
  if (!(error instanceof ApiError)) return null;
  return numberErrorBody.safeParse(error.body).data?.message ?? null;
}

export function numberErrorText(error: unknown): string {
  const code = numberErrorCode(error);
  return code ? t.numbers.errors[code] : t.numbers.errors.generic;
}
