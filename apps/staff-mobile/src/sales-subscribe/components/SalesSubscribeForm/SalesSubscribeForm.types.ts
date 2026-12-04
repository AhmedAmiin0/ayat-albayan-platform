import type { SalesFamilyStudent } from '@ab/shared';
import type { useCustomPrice } from '@/subscribe';
import type { useSalesCreateSubscription } from '@/sales-subscribe/hooks/use-sales-subscribe';
import type { useLinkPay } from '@/sales-subscribe/payment-link/use-link-pay';
import type { checkStart } from '@/sales-subscribe/lib/start-date';
import type { useSalesSubscribeForm } from './use-sales-subscribe-form';

export interface SalesSubscribeFormProps {
  phone: string;
  /** Her students of the family (at least one). */
  students: readonly SalesFamilyStudent[];
  /** The picked child, '' = none yet; the screen holds it (its title follows the child). */
  studentId: string;
  onPick: (id: string) => void;
  /** A due child starts from its `renewal`, still editable. */
  renew?: boolean;
  /** Back to the chat once a payment link's text is in its box. */
  onDone: () => void;
}

/** What the form's parts read: its state. */
export interface FormPartProps {
  form: ReturnType<typeof useSalesSubscribeForm>;
}

export type StartCheck = ReturnType<typeof checkStart>;
export type StartBody = Extract<StartCheck, { ok: true }>['body'];

export interface BankParts {
  save: Pick<
    ReturnType<typeof useSalesCreateSubscription>,
    'isPending' | 'isSuccess' | 'error' | 'reset'
  >;
  custom: Pick<ReturnType<typeof useCustomPrice>, 'on' | 'setOn' | 'ok'>;
  /** The quote is in for a picked child. */
  ready: boolean;
}

type LinkPay = ReturnType<typeof useLinkPay>;

export interface LinkParts {
  pay: Pick<LinkPay, 'custom' | 'setCustom' | 'error' | 'reset'> & {
    create: Pick<LinkPay['create'], 'isPending'>;
    /** The link's own quote; none yet means it cannot be sent. */
    priced: object | null | undefined;
  };
}
