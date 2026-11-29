import { Button, FormAlert, Skeleton, t } from '@ab/web-kit';
import type { SavedRepliesStatusProps } from './SavedRepliesStatus.types';

export function SavedRepliesStatus({ pending, failed, empty, onRetry }: SavedRepliesStatusProps) {
  return (
    <>
      {pending && (
        <div aria-busy="true" className="grid gap-2 py-2">
          <span className="sr-only">{t.common.loading}</span>
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/2" />
        </div>
      )}
      <div aria-live="polite">
        {failed && (
          <div className="grid justify-items-start gap-2">
            <FormAlert>{t.savedReplies.loadError}</FormAlert>
            <Button size="sm" variant="secondary" onClick={onRetry}>
              {t.savedReplies.retry}
            </Button>
          </div>
        )}
        {empty && <p className="text-sm text-ink-2">{t.savedReplies.emptyShared}</p>}
      </div>
    </>
  );
}
