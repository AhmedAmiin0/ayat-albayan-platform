import type { BookingResult } from '@ab/schedule';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingKind, InvoiceView } from '@/features/teaching/booking/draft/contract';

export interface BookedPanelProps {
  result: BookingResult;
  teacherId: string;
  /** The family's zone, for the first lesson's local time. */
  tz: string;
  /** A subscription or makeup shows its invoice; a makeup never offers a subscription. */
  kind?: BookingKind;
  /** A regular package offers subscribing this student (R-SUB-01). */
  subscribeFor?: PickedStudent | null;
  /** Booked from a lead: returning opens their WhatsApp thread. */
  chatPhone?: string | null;
}

export interface PaymentTarget {
  invoiceId: string;
  student: PickedStudent;
}

export interface BookedPanelState {
  sales: boolean;
  backToChat: (() => void) | null;
  subscribed: boolean;
  paid: boolean;
  /** The subscription offer stays until one is saved. */
  offer: boolean;
  /** The first lesson's week in the viewer's zone, as the calendar uses. */
  week: string | undefined;
  firstAt: string | undefined;
  invoice: InvoiceView | undefined;
  /** A subscribed package's invoice can be paid from here once. */
  canRecord: boolean;
  payFor: PaymentTarget | null;
  subscribeDialogFor: PickedStudent | null;
  openSubscribe: () => void;
  closeSubscribe: () => void;
  onSubscribed: () => void;
  openPay: () => void;
  closePay: () => void;
  onPaid: () => void;
}
