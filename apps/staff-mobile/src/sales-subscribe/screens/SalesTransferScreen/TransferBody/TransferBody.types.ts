import type { SalesFamilyView, SalesPaymentView } from '@ab/shared';
import type { TransferPackagesProps } from './TransferPackages';

export interface TransferBodyProps {
  done: SalesPaymentView | null;
  failed: boolean;
  family: SalesFamilyView | undefined;
  onRetry: () => void;
  onBack: () => void;
  packages: TransferPackagesProps;
}
