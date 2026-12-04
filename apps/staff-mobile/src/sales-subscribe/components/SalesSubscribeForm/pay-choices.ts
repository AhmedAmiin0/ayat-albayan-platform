import { salesErrorText } from '@/sales-subscribe/lib/sales-errors';
import { linkErrorText } from '@/sales-subscribe/payment-link/link-text';
import type { BankParts, LinkParts } from './SalesSubscribeForm.types';

/** Bank transfer: the custom amount sets the package price; saved means busy until it leaves. */
export const bankChoice = ({ save, custom, ready }: BankParts) => ({
  pill: { on: custom.on, onChange: custom.setOn },
  busy: save.isPending,
  buttonBusy: save.isPending || save.isSuccess,
  disabled: !ready || !custom.ok,
  failed: save.error,
  reset: save.reset,
  errorText: salesErrorText,
});

/** Payment link: it has its own custom amount and price, and its own error words first. */
export const linkChoice = ({ pay }: LinkParts) => ({
  pill: { on: pay.custom, onChange: pay.setCustom },
  busy: pay.create.isPending,
  buttonBusy: pay.create.isPending,
  disabled: !pay.priced,
  failed: pay.error,
  reset: pay.reset,
  errorText: (failed: unknown) => linkErrorText(failed, salesErrorText(failed)),
});
