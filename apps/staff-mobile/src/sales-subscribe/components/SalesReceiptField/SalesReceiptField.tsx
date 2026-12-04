import { View } from 'react-native';
import { ErrorLine, FormLabel } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AttachmentRow } from '@/payments';
import { ReceiptAdd } from './ReceiptAdd';
import type { SalesReceiptFieldProps } from './SalesReceiptField.types';
import { useSalesReceiptField } from './use-sales-receipt-field';

/** R-ASST-04: optional, up to 5; chat files are copied at once, photos upload on save. */
export function SalesReceiptField(props: SalesReceiptFieldProps) {
  const { m, target, value, full, browsing, toggle, busyId, fromChat, fromPhoto, remove, error } =
    useSalesReceiptField(props);
  return (
    <View style={{ gap: 8 }}>
      <FormLabel>{m.attachments}</FormLabel>
      <Note>{m.attachmentsHint}</Note>
      {value.map((item, i) => (
        <AttachmentRow
          key={item.kind === 'chat' ? item.path : item.receipt.uri}
          item={item}
          n={i + 1}
          text={m}
          onRemove={() => remove(i)}
        />
      ))}
      {full ? (
        <Note>{m.attachmentsMax}</Note>
      ) : (
        <ReceiptAdd
          target={target}
          browsing={browsing}
          busyId={busyId}
          onToggle={toggle}
          onPick={fromChat}
          onPhoto={fromPhoto}
        />
      )}
      {error === null ? null : <ErrorLine message={error} />}
    </View>
  );
}
