import { savedReplyErrorSchema } from '@ab/shared';
import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { ChatFileError } from '@/inbox/composer/send-file';

export function replyError(error: unknown): string {
  if (error instanceof ChatFileError) return t.inbox.error[error.code];
  const code = apiErrorCode(error);
  const files: Record<string, string> = t.inbox.error;
  const own: Record<string, string> = t.savedReplies.errors;
  const known = savedReplyErrorSchema.safeParse(code);
  if (!known.success) return t.savedReplies.errors.generic;
  return own[known.data] ?? files[known.data] ?? t.savedReplies.errors.generic;
}
