import { OpenPackageAlert } from '@/features/finance/subscriptions';
import { linkStepErrorText } from '@/features/sales/sales-money/errors';
import { PackageLinkAction } from '@/features/sales/sales-money/payment-link/PackageLinkAction';
import type { LinkSaveAlertProps } from './LinkSaveAlert.types';

/** A failed link create; an open package in the way offers the same ways out as the bank save. */
export function LinkSaveAlert(props: LinkSaveAlertProps) {
  const { error, chat, onStartFrom, onCancelUnpaid } = props;
  return (
    <OpenPackageAlert
      error={error}
      text={linkStepErrorText(error)}
      onStartFrom={onStartFrom}
      onCancelUnpaid={onCancelUnpaid}
      action={(id) => <PackageLinkAction subscriptionId={id} chat={chat} />}
    />
  );
}
