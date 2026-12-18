import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { SheetRetryProps } from './SheetRetry.types';

/** The list could not be read: why, and a full-size retry for a tablet in the lesson. */
export function SheetRetry({ onRetry }: SheetRetryProps) {
  return (
    <div className="grid gap-2">
      <FormAlert>{t.bookRoom.sheet.failed}</FormAlert>
      <Button type="button" variant="secondary" className="min-h-11" onClick={onRetry}>
        {t.bookRoom.sheet.retry}
      </Button>
    </div>
  );
}
