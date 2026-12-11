import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

type InvoicePatch = Partial<Pick<BookingDraft, 'invoice' | 'familyInvoices'>>;

export interface InvoiceStepProps {
  draft: Pick<
    BookingDraft,
    'invoice' | 'requestId' | 'students' | 'guests' | 'chatPhone' | 'familyInvoices'
  >;
  /** The first family's WhatsApp number (E.164): the student's guardian, or the lead's number. */
  chatPhone: string | null;
  onChange: (patch: InvoicePatch) => void;
}
