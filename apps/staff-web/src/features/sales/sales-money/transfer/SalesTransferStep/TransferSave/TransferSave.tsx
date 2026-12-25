import { Button, t } from '@ab/web-kit';
import type { TransferSaveProps } from './TransferSave.types';

/** Saves the transfer, or reads the family again when that failed and the transfer waits for it. */
export function TransferSave({ formId, ready, saving, family }: TransferSaveProps) {
  if (family.problem) {
    return (
      <Button type="button" variant="secondary" onClick={family.readAgain}>
        {t.common.retry}
      </Button>
    );
  }
  return (
    <Button type="submit" form={formId} disabled={!ready || saving || family.waits}>
      {saving ? t.salesMoney.saving : t.salesMoney.saveTransfer}
    </Button>
  );
}
