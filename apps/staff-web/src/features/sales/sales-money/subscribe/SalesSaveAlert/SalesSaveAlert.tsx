import { Button, t } from '@ab/web-kit';
import { OpenPackageAlert } from '@/features/finance/subscriptions';
import { packageErrorText } from '@/features/sales/sales-money/errors';
import { openSavedOf } from './open-saved';
import type { SalesSaveAlertProps } from './SalesSaveAlert.types';

/** The save's failure; the identical open package (409) continues to its transfer. */
export function SalesSaveAlert(props: SalesSaveAlertProps) {
  const { error, students, onSaved, onStartFrom, onCancelUnpaid } = props;
  const openSaved = openSavedOf(students, onSaved);
  return (
    <OpenPackageAlert
      error={error}
      text={packageErrorText(error)}
      onStartFrom={onStartFrom}
      onCancelUnpaid={onCancelUnpaid}
      action={(id) => (
        <Button type="button" variant="secondary" size="sm" onClick={() => openSaved(id)}>
          {t.openPackage.open}
        </Button>
      )}
    />
  );
}
