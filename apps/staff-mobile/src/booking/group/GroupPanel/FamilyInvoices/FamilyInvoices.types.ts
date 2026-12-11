import type { InvoiceDraft } from '@/booking/shared/contract';
import type { OtherFamily } from '@/booking/group/group.types';

export interface FamilyInvoicesProps {
  requestId: string;
  families: readonly OtherFamily[];
  invoiceOf: (phone: string) => InvoiceDraft | null;
  /** The API's refusal of the family's file, until it picks another. */
  refusedOf: (phone: string) => string | null;
  onChange: (phone: string, invoice: InvoiceDraft | null) => void;
}
