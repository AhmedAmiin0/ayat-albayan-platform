import { usePaymentAttachments } from '@/core/lib/money/money-reads';
import { attachmentRows } from '@/core/ui/payment-files/attachments';
import type { AttachmentsBodyProps } from './AttachmentsBody.types';

export function useAttachmentsBody({ path, open }: AttachmentsBodyProps) {
  const files = usePaymentAttachments(path, open);
  const rows = attachmentRows(Array.isArray(files.data) ? files.data : []);
  return { files, rows };
}
