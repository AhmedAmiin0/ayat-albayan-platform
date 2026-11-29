import { Button, t } from '@ab/web-kit';
import { OpenPackageAlert } from '@/features/finance/subscriptions';
import { salesErrorText } from '@/features/sales/sales-money/errors';
import type { SalesSaveAlertProps } from './SalesSaveAlert.types';

/** The save's failure; the identical open package (409) continues to its transfer. */
export function SalesSaveAlert({ error, students, onSaved }: SalesSaveAlertProps) {
  const open = students.flatMap((s) => s.open);
  return (
    <OpenPackageAlert
      error={error}
      text={salesErrorText(error)}
      action={(id) => (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => open.filter((o) => o.id === id).forEach(onSaved)}
        >
          {t.openPackage.open}
        </Button>
      )}
    />
  );
}
