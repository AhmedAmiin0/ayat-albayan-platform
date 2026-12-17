import { apiErrorCode } from '@ab/client-core';
import { teacherChatErrorSchema } from '@ab/shared';
import { t } from '@ab/web-kit';

/** A refused save in words: the 409 reasons by name, anything else the generic sentence. */
export function teacherChatErrorText(error: unknown): string {
  const code = teacherChatErrorSchema.safeParse(apiErrorCode(error)).data;
  return code ? t.teacherChatAdmin.errors[code] : t.teacherChatAdmin.errors.generic;
}
