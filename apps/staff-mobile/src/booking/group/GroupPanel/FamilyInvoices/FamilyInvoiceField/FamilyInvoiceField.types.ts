import type { InvoiceDraft } from '@/booking/shared/contract';
import type { OtherFamily } from '@/booking/group/group.types';

export interface FamilyInvoiceFieldProps {
  /** The wizard's request id: the upload path is signed for it, and POST /booking sends it. */
  requestId: string;
  /** Its chat is the one the WhatsApp files come from: the API copies only that family's. */
  family: OtherFamily;
  value: InvoiceDraft | null;
  /** The API refused this family's file: its line shows here, with no way to the first's step. */
  refused: string | null;
  onChange: (invoice: InvoiceDraft | null) => void;
}
