import type { SubscriptionPricing } from '@ab/money';
import type { LinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';
import type { useSalesCustomPrice } from '@/features/sales/sales-money/subscribe/use-sales-quote';
import type { useSalesSave } from '@/features/sales/sales-money/subscribe/use-sales-save';
import type { useSubscribeStart } from '@/features/sales/sales-money/subscribe/use-subscribe-start';
import type { useTeacherPick } from '@/features/sales/sales-money/subscribe/SalesTeacherField';
import type { startBody } from '@/features/sales/sales-money/subscribe/lib/start-body';
import type { useSalesSubscribeStep } from './use-sales-subscribe-step';
import type { PaymentLinkView, SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';

export type PayMethod = 'bank' | 'online';

export interface SalesSubscribeStepProps {
  students: SalesFamilyStudent[];
  /**
   * The chat's phone: sent only for a child not hers (chatBinding, sales.renew_any,
   * docs/16 row 38).
   */
  phone?: string | undefined;
  /** The student already picked (a renewal); else the only one, or none. */
  picked?: string | undefined;
  /** A renewal: only her students due for one, the calculator prefilled from the picked one's. */
  renew?: boolean | undefined;
  onClose: () => void;
  onSaved: (sub: SalesMoneySubscriptionView) => void;
  /** An online payment: the link made (its unpaid package with it), to send in the chat. */
  onLinked: (link: PaymentLinkView) => void;
}

export interface StudentPickInput {
  students: SalesFamilyStudent[];
  picked?: string | undefined;
  renew: boolean;
}

export interface SubmitButtonInput {
  studentId: string;
  online: boolean;
  savePending: boolean;
  linkReady: boolean;
  linkPending: boolean;
}

export interface StepPartsInput {
  studentId: string;
  online: boolean;
  canOnline: boolean;
  saveError: boolean;
  linkError: boolean;
}

export interface StepParts {
  methods: boolean;
  quote: boolean;
  link: boolean;
  teacher: boolean;
  saveError: boolean;
  linkError: boolean;
}

export interface StepViewInput {
  studentId: string;
  online: boolean;
  canOnline: boolean;
  child: SalesFamilyStudent | undefined;
  save: { isPending: boolean; isError: boolean };
  pay: { ready: boolean; create: { isPending: boolean; isError: boolean } };
}

export interface StepView {
  parts: StepParts;
  disabled: boolean;
  label: string;
  childName: string;
}

export interface SubscribePayOpts {
  students: SalesFamilyStudent[];
  studentId: string;
  pricing: SubscriptionPricing;
  onLinked: (link: PaymentLinkView) => void;
}

export interface SubmitDeps {
  studentId: string;
  online: boolean;
  pricing: SubscriptionPricing;
  lessonsTotal: number;
  bind: { phone?: string };
  teacher: TeacherPick;
  start: SubscribeStart;
  price: SalesCustomPrice;
  pay: LinkPay;
  save: SalesSave;
}

export type TeacherPick = ReturnType<typeof useTeacherPick>;
export type SubscribeStart = ReturnType<typeof useSubscribeStart>;
export type SalesCustomPrice = ReturnType<typeof useSalesCustomPrice>;
export type SalesSave = ReturnType<typeof useSalesSave>;
export type SubscribeStep = ReturnType<typeof useSalesSubscribeStep>;

export type StartCheck = ReturnType<typeof startBody>;
