import { View } from 'react-native';
import { t, Button, ErrorLine, FormLabel, Note, space } from '@ab/mobile-kit';
import { ChatMediaSheet } from '@/booking/invoice/ChatMediaSheet';
import { InvoiceActions } from '@/booking/invoice/InvoiceActions';
import { InvoicePreview } from '@/booking/invoice/InvoicePreview';
import type { FamilyInvoiceFieldProps } from './FamilyInvoiceField.types';
import { useFamilyInvoiceField } from './use-family-invoice-field';

export function FamilyInvoiceField(props: FamilyInvoiceFieldProps) {
  const f = useFamilyInvoiceField(props);
  if (f.chat) {
    return <ChatMediaSheet phone={props.family.phone} onClose={f.closeChat} onPick={f.fromChat} />;
  }
  return (
    <View style={{ gap: space[3] }}>
      <FormLabel required>{f.label}</FormLabel>
      {f.shown ? (
        <InvoicePreview uri={f.shown.uri} mime={f.shown.mime} caption={f.caption} />
      ) : null}
      {f.up.busy ? <Note>{t.booking.invoice.uploading}</Note> : null}
      <InvoiceActions
        picked={props.value !== null}
        busy={f.up.busy}
        onPick={(source) => void f.up.pick(source)}
        onChat={f.openChat}
        onRemove={() => props.onChange(null)}
      />
      {f.retryUpload ? (
        <Button variant="secondary" label={t.booking.mobile.retryUpload} onPress={f.retryUpload} />
      ) : null}
      {f.up.error ? <ErrorLine message={f.up.error} /> : null}
      {props.refused ? <ErrorLine message={props.refused} /> : null}
    </View>
  );
}
