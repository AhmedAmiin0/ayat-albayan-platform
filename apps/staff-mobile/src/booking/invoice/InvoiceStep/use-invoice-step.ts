import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { InvoiceDraft, ThreadMediaItem } from '@/booking/shared/contract';
import { useInvoiceUpload } from '@/booking/invoice/use-invoice-upload';
import type { Receipt } from '@/core/lib/receipts/receipt';
import type { InvoiceStepProps } from './InvoiceStep';

const fromChat = (value: InvoiceDraft | null) => value?.source === 'whatsapp';

/** What the preview shows: the uploaded invoice, else the photo whose upload failed. */
function shownInvoice(value: InvoiceDraft | null, retry: Receipt | null) {
  return value ?? (retry && { uri: retry.uri, mime: retry.mime });
}

function useChatSheet(chatPhone: string | null | undefined) {
  const [chat, setChat] = useState(false);
  return {
    sheetPhone: chat ? chatPhone : null,
    closeChat: () => setChat(false),
    openChat: chatPhone ? () => setChat(true) : undefined,
  };
}

export function useInvoiceStep({
  requestId,
  chatPhone,
  value,
  onChange,
  onNext,
}: InvoiceStepProps) {
  const up = useInvoiceUpload(requestId, onChange);
  const sheet = useChatSheet(chatPhone);
  const retry = up.pending;
  const pickFromChat = (item: ThreadMediaItem, thumbnail: string | null) => {
    up.clearPending();
    up.setError(null);
    onChange({ source: 'whatsapp', messageId: item.message_id, mime: item.mime, uri: thumbnail });
    sheet.closeChat();
  };
  return {
    ...sheet,
    up,
    pickFromChat,
    shown: shownInvoice(value, retry),
    caption: fromChat(value) ? t.booking.invoice.fromChat : t.booking.mobile.invoiceUploaded,
    retryUpload: retry && up.error ? () => void up.upload(retry) : null,
    next: () => (value ? onNext() : up.setError(t.booking.error.invoice_required)),
  };
}
