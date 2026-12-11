import { t } from '@ab/web-kit';
import {
  familyInvoicePatch,
  otherFamilies,
} from '@/features/teaching/booking/draft/draft.families';
import { InvoiceField } from '@/features/teaching/booking/invoice/InvoiceField';
import type { InvoiceStepProps } from './InvoiceStep.types';

/**
 * The invoice step (R-PAY-03): required for a subscription and a makeup, never for a trial. Each
 * family pays for its own children, so every other family of a group lesson adds its own.
 */
export function InvoiceStep({ draft, chatPhone, onChange }: InvoiceStepProps) {
  const families = otherFamilies(draft);
  return (
    <div className="grid gap-5 sm:max-w-lg">
      {families.length > 0 && <p className="text-sm text-ink-2">{t.booking.invoice.eachFamily}</p>}
      <InvoiceField
        value={draft.invoice}
        requestId={draft.requestId}
        chatPhone={chatPhone}
        onChange={(invoice) => onChange({ invoice })}
      />
      {families.map((family) => (
        <InvoiceField
          key={family.phone}
          label={t.booking.invoice.familyLabel.replace('{name}', family.name)}
          value={family.invoice}
          requestId={draft.requestId}
          chatPhone={family.phone}
          onChange={(invoice) => onChange(familyInvoicePatch(draft, family.phone, invoice))}
        />
      ))}
    </div>
  );
}
