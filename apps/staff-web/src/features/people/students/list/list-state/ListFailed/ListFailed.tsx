import { Button, FormAlert, t } from '@ab/web-kit';
import type { ListFailedProps } from './ListFailed.types';

/** The first read of the list failed. */
export function ListFailed({ onRetry }: ListFailedProps) {
  return (
    <FormAlert className="mb-3">
      {t.common.loadFailed}{' '}
      <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
        {t.common.retry}
      </Button>
    </FormAlert>
  );
}
