import { Button, FormAlert, ListSkeleton, t } from '@ab/web-kit';
import type { CardLoadStateProps } from './CardLoadState.types';

/** A failed read must not read as «no package»: it says so and offers a retry. */
export function CardLoadState({ state, onRetry }: CardLoadStateProps) {
  return (
    <>
      {state === 'loading' && <ListSkeleton rows={2} className="py-0" />}
      {state === 'error' && (
        <FormAlert>
          {t.common.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
    </>
  );
}
