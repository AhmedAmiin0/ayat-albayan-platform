import { attachmentUploadSchema } from '@ab/shared';
import { t } from '@ab/web-kit';
import { reportErrorText } from '@/features/reporting/reports/api';

/** A file refused before upload names its own reason; else the failed upload or removal. */
export function attachmentError(local: string | null, failure: Error | null): string | null {
  if (local) return (t.reports.error as Record<string, string>)[local] ?? null;
  return failure ? reportErrorText(failure) : null;
}

/** Why a file is refused before upload, or null when it may go. */
export function refusal(file: Pick<File, 'type' | 'size'>): string | null {
  const check = attachmentUploadSchema.safeParse({ mime: file.type, size: file.size });
  return check.success ? null : (check.error.issues[0]?.message ?? 'attachment_type');
}
