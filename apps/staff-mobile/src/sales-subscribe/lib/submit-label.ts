import { t } from '@ab/mobile-kit';

const IDLE_AND_BUSY = {
  online: [t.paymentLinks.create, t.paymentLinks.creating],
  bank: [t.salesMoney.saveSubscription, t.salesMoney.saving],
} as const;

/** The subscribe button: a payment link online, else the saved package for a bank transfer. */
export function submitLabel(online: boolean, busy: boolean): string {
  const [idle, pending] = online ? IDLE_AND_BUSY.online : IDLE_AND_BUSY.bank;
  return busy ? pending : idle;
}
