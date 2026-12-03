import { View } from 'react-native';
import { t, Button, ErrorLine, FormLabel } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ChatMediaSheet } from '@/booking/invoice/ChatMediaSheet';
import type { InvoiceDraft } from '@/booking/shared/contract';
import { InvoiceActions } from '@/booking/invoice/InvoiceActions';
import { InvoicePreview } from '@/booking/invoice/InvoicePreview';
import { useInvoiceStep } from './use-invoice-step';

export interface InvoiceStepProps {
  /** The wizard's request id: the upload path is signed for it, and POST /booking sends it too. */
  requestId: string;
  /** The guardian's WhatsApp number; absent means no from-chat button. */
  chatPhone?: string | null;
  value: InvoiceDraft | null;
  onChange: (invoice: InvoiceDraft | null) => void;
  onNext: () => void;
}

/** Required; uploads on pick, and a failed upload keeps the photo so nothing is picked twice. */
export function InvoiceStep(props: InvoiceStepProps) {
  const s = useInvoiceStep(props);
  if (s.sheetPhone) {
    return <ChatMediaSheet phone={s.sheetPhone} onClose={s.closeChat} onPick={s.pickFromChat} />;
  }
  return (
    <View style={{ gap: 12 }}>
      <FormLabel required>{t.booking.invoice.label}</FormLabel>
      <Note>{t.booking.invoice.hint}</Note>
      {s.shown ? (
        <InvoicePreview uri={s.shown.uri} mime={s.shown.mime} caption={s.caption} />
      ) : null}
      {s.up.busy ? <Note>{t.booking.invoice.uploading}</Note> : null}
      <InvoiceActions
        picked={props.value !== null}
        busy={s.up.busy}
        onPick={(source) => void s.up.pick(source)}
        onChat={s.openChat}
        onRemove={() => props.onChange(null)}
      />
      {s.retryUpload ? (
        <Button variant="secondary" label={t.booking.mobile.retryUpload} onPress={s.retryUpload} />
      ) : null}
      {s.up.error ? <ErrorLine message={s.up.error} /> : null}
      <Button label={t.booking.next} busy={s.up.busy} onPress={s.next} />
    </View>
  );
}
