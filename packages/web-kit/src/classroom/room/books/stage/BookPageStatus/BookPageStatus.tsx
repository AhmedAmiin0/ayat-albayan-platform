import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookPageStatusProps } from './BookPageStatus.types';

const PAGE_WORDS = { loading: t.bookRoom.loading, failed: t.bookRoom.failed };

/** While the page image (or a typed book's text) loads, or when it could not be read. */
export function BookPageStatus({ failed, onRetry, words = PAGE_WORDS }: BookPageStatusProps) {
  if (failed) {
    return (
      <div className="mx-auto grid max-w-md gap-3 py-10" data-testid="book-page-failed">
        <FormAlert>{words.failed}</FormAlert>
        {onRetry && (
          <Button
            type="button"
            variant="secondary"
            className="min-h-11 justify-self-start"
            onClick={onRetry}
          >
            {t.bookRoom.retry}
          </Button>
        )}
      </div>
    );
  }
  return (
    <p role="status" className="py-10 text-center text-sm text-ink-2">
      {words.loading}
    </p>
  );
}
