import { View } from 'react-native';
import { t, FormLabel } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { Note } from '@/core/ui/feedback/Note';
import { AttachmentRow } from './AttachmentRow';
import { type Attachment, attachmentsFull } from './attachments';
import { PhotoButtons } from '@/core/ui/form/PhotoButtons';

export interface AttachmentsFieldProps {
  value: readonly Attachment[];
  /** What was picked may be read late: after another file, or once one was removed. */
  onAdd: (receipt: Receipt) => void;
  onRemove: (index: number) => void;
}

/** Bank transfers only: up to 5 photos or PDFs, uploaded on save (receipt-upload-url). */
export function AttachmentsField({ value, onAdd, onRemove }: AttachmentsFieldProps) {
  const p = t.payments;
  return (
    <View style={{ gap: 8 }}>
      <FormLabel>{p.attachments}</FormLabel>
      <Note>{p.attachmentsHint}</Note>
      {value.map((item, i) => (
        <AttachmentRow
          key={item.kind === 'chat' ? item.path : item.receipt.uri}
          item={item}
          n={i + 1}
          text={p}
          onRemove={() => onRemove(i)}
        />
      ))}
      {attachmentsFull(value) ? (
        <Note>{t.salesMoney.attachmentsMax}</Note>
      ) : (
        <PhotoButtons
          camera={p.mobile.takePhoto}
          library={p.mobile.pickPhoto}
          pdf={p.mobile.pickPdf}
          tooLarge={p.error.receipt_too_large}
          onPicked={onAdd}
        />
      )}
    </View>
  );
}
