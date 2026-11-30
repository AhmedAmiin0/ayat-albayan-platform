import type { SalesMoneySubscriptionView } from '@ab/shared';
import type {
  SalesTransferStepProps,
  TransferStep,
} from '@/features/sales/sales-money/transfer/SalesTransferStep/SalesTransferStep.types';

export interface PackageSectionProps extends Pick<
  SalesTransferStepProps,
  'onClose' | 'onBookCourse' | 'chat'
> {
  sub: SalesMoneySubscriptionView;
  step: TransferStep;
}
