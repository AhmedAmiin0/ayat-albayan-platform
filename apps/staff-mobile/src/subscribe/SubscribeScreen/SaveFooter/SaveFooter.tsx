import { pathKey, t, Button } from '@ab/mobile-kit';
import { adminCancelPackage } from '@/payments';
import { OpenPackageError } from '@/subscribe/OpenPackageError';
import { subscribeErrorText } from '@/subscribe/subscribe-form';
import { SavedPanel } from '@/subscribe/SubscribeParts';
import type { SaveFooterProps } from './SaveFooter.types';

/** The save error (an open package to pay, cancel or start after), then saved or the button. */
export function SaveFooter(props: SaveFooterProps) {
  const { save, studentId, canSave, onStartFrom, onSubmit, onBack, onOpen } = props;
  return (
    <>
      {save.isError ? (
        <OpenPackageError
          error={save.error}
          text={subscribeErrorText(save.error, 'save')}
          onOpen={onOpen}
          onStartFrom={onStartFrom}
          cancelUnpaid={{
            cancel: adminCancelPackage,
            stale: [['students', studentId], pathKey('/subscriptions')],
            onDone: save.reset,
          }}
        />
      ) : null}
      {save.isSuccess ? (
        <SavedPanel onBack={onBack} />
      ) : (
        <Button
          label={save.isPending ? t.common.saving : t.inbox.subscription.make}
          busy={save.isPending}
          disabled={!canSave}
          onPress={onSubmit}
        />
      )}
    </>
  );
}
