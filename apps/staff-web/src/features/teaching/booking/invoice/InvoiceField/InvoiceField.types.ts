import type { InvoiceDraft } from '@/features/teaching/booking/draft/draft';

export interface InvoiceFieldProps {
  value: InvoiceDraft | null;
  /** The wizard's request id: the upload path belongs to it. */
  requestId: string;
  /** The family's WhatsApp number; picking from the chat shows only with it. */
  chatPhone: string | null;
  onChange: (invoice: InvoiceDraft | null) => void;
}
