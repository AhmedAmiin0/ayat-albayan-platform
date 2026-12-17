import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { ThreadMediaItem } from '@/booking/shared/contract';
import { useInvoiceUpload } from '@/booking/invoice/use-invoice-upload';
import type { FamilyInvoiceFieldProps } from './FamilyInvoiceField.types';

/** The invoice step's picker for one more family: upload on pick, or a file from its chat. */
export function useFamilyInvoiceField(props: FamilyInvoiceFieldProps) {
  const { requestId, family, value, onChange } = props;
  const up = useInvoiceUpload(requestId, onChange);
  const [chat, setChat] = useState(false);
  const retry = up.pending;
  const uploaded = t.booking.mobile.invoiceUploaded;
  const fromChat = (item: ThreadMediaItem, thumbnail: string | null) => {
    up.clearPending();
    up.setError(null);
    onChange({ source: 'whatsapp', messageId: item.message_id, mime: item.mime, uri: thumbnail });
    setChat(false);
  };
  return {
    up,
    chat,
    openChat: () => setChat(true),
    closeChat: () => setChat(false),
    fromChat,
    label: t.booking.invoice.familyLabel.replace('{name}', family.guardianName),
    shown: value ?? retry,
    caption: value?.source === 'whatsapp' ? t.booking.invoice.fromChat : uploaded,
    retryUpload: up.error && retry ? () => void up.upload(retry) : null,
  };
}
