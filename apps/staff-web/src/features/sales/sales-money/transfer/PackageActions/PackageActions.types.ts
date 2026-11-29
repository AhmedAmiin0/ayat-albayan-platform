import type { SalesMoneySubscriptionView } from '@ab/shared';
import type { PackageLinkChat } from '@/features/sales/sales-money/payment-link/PackageLinkAction';

export interface PackageActionsProps {
  sub: SalesMoneySubscriptionView;
  /** One of her own children: a child not hers is paid and sent from its chat only. */
  own: boolean;
  chat?: PackageLinkChat | undefined;
  /** The package was cancelled: the step has nothing left to pay. */
  onCancelled: () => void;
  /** A card link was made and its sheet closed: the step's package is stale. */
  onLinked: () => void;
}
