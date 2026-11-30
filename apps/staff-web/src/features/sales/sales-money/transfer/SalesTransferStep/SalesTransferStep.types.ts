import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import type { Bind } from '@/features/sales/sales-money/api';
import type { PackageLinkChat } from '@/features/sales/sales-money/payment-link/PackageLinkAction';
import type { useSalesTransferStep } from './use-sales-transfer-step';

export interface SalesTransferStepProps {
  /** The package just created in step 1; else she picks one of `packages`. */
  fixed: SalesMoneySubscriptionView | null;
  packages: SalesMoneySubscriptionView[];
  onClose: () => void;
  onSaved: (payment: SalesPaymentView) => void;
  /** Books the course days for the new package's student. */
  onBookCourse?: (() => void) | undefined;
  /** The chat's phone for a child not hers (sales.renew_any): transfer only, never cancel. */
  bindOf?: ((studentId: string) => Bind) | undefined;
  /** Where a card link for the package can be sent from. */
  chat?: PackageLinkChat | undefined;
}

export type TransferStep = ReturnType<typeof useSalesTransferStep>;
