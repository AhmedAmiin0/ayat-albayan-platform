import { t, EmptyState, ErrorState } from '@ab/mobile-kit';
import { TransferDone } from '@/sales-subscribe/components/TransferDone';
import type { TransferBodyProps } from './TransferBody.types';
import { TransferPackages } from './TransferPackages';

/** The screen's body: the receipt once sent, else the error, nothing due, or the open packages. */
export function TransferBody(props: TransferBodyProps) {
  const { done, failed, family, onRetry, onBack, packages } = props;
  const empty = family?.students.length ? t.salesMoney.nothingDue : t.salesMoney.noOwnStudents;
  if (done) return <TransferDone payment={done} onDone={onBack} />;
  if (failed) return <ErrorState onRetry={onRetry} />;
  if (!family) return null;
  if (packages.open.length > 0) return <TransferPackages {...packages} />;
  return <EmptyState title={empty} />;
}
