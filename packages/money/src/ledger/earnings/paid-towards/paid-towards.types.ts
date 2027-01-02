import type { TeacherPaymentView } from '../earnings-view-schemas';

export interface PaidTowards {
  payment: Pick<TeacherPaymentView, 'amount' | 'voided_at'>;
  /** The sends that may have booked it; with nothing ticked one pays for every session. */
  sends: readonly { amount: number; earningIds: readonly string[] | undefined }[];
  /** The sessions asked about; undefined: all that is owed. */
  earningIds: readonly string[] | undefined;
}
