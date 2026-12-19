import { apiErrorCode } from '@ab/client-core';
import { lessonCallRefusalSchema } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** A refused press (403/409 with a typed code, docs/79) in words; anything else offers a retry. */
export function ringRefusalText(error: unknown): string | null {
  if (error === null || error === undefined) return null;
  const code = lessonCallRefusalSchema.safeParse(apiErrorCode(error));
  return code.success ? t.lessonCall.refusal[code.data] : t.lessonCall.web.failed;
}
