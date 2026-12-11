import { View } from 'react-native';
import { t, Note, space } from '@ab/mobile-kit';
import { FamilyInvoiceField } from './FamilyInvoiceField';
import type { FamilyInvoicesProps } from './FamilyInvoices.types';

/** Each family pays for its own children: the chat family's invoice came first, these follow. */
export function FamilyInvoices(props: FamilyInvoicesProps) {
  const { requestId, families, invoiceOf, refusedOf, onChange } = props;
  return (
    <View style={{ gap: space[4] }}>
      <Note>{t.booking.invoice.eachFamily}</Note>
      {families.map((family) => (
        <FamilyInvoiceField
          key={family.phone}
          requestId={requestId}
          family={family}
          value={invoiceOf(family.phone)}
          refused={refusedOf(family.phone)}
          onChange={(invoice) => onChange(family.phone, invoice)}
        />
      ))}
    </View>
  );
}
