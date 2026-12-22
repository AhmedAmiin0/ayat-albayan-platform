import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const S = t.crm.contacts.web.import;
const uploadCode = z.enum(['file_too_large', 'too_many_rows', 'not_csv', 'empty_file']);

/** The server's refusal of the file in words (it parses and checks the file, not the browser). */
export function uploadErrorText(error: unknown): string | null {
  if (error === null || error === undefined) return null;
  const code = uploadCode.safeParse(apiErrorCode(error));
  return code.success ? S.errors[code.data] : t.common.error;
}
