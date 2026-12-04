import { t, Button } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { PhotoButtons } from '@/payments';
import { ChatReceiptList } from '@/sales-subscribe/receipts/ChatReceiptList';
import type { ReceiptAddProps } from './ReceiptAdd.types';

/** Another receipt: a file from the family chat, or a photo. */
export function ReceiptAdd({
  target,
  browsing,
  busyId,
  onToggle,
  onPick,
  onPhoto,
}: ReceiptAddProps) {
  const m = t.salesMoney;
  return (
    <>
      <Button variant="secondary" label={m.receiptFromChat} onPress={onToggle} />
      {browsing ? (
        <ChatReceiptList
          studentId={target.studentId}
          {...(target.bind ? { bind: target.bind } : {})}
          busyId={busyId}
          onPick={onPick}
        />
      ) : null}
      <Note>{m.receiptUpload}</Note>
      <PhotoButtons
        camera={m.receiptCamera}
        library={m.receiptLibrary}
        tooLarge={m.error.receipt_too_large}
        onPicked={onPhoto}
      />
    </>
  );
}
