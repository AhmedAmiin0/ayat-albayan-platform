import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { PageStatusProps } from './PageStatus.types';

/** While the page file loads, or when it could not be read. */
export function PageStatus({ failed, onRetry }: PageStatusProps) {
  if (failed) {
    return (
      <div className="mx-auto grid max-w-md gap-3 py-10">
        <FormAlert>{t.mushaf.failed}</FormAlert>
        <Button type="button" variant="secondary" className="justify-self-start" onClick={onRetry}>
          {t.mushaf.retry}
        </Button>
      </div>
    );
  }
  return (
    <p role="status" className="py-10 text-center text-sm text-ink-2">
      {t.mushaf.loading}
    </p>
  );
}
