import { router } from 'expo-router';
import { pathKey, t, Button } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { adminCancelPackage } from '@/payments';
import { OpenPackageError } from '@/subscribe/OpenPackageError';
import { subscribeErrorText } from '@/subscribe/subscribe-form';
import { SavedPanel } from '@/subscribe/SubscribeParts';
import type { SaveFooterProps } from './SaveFooter.types';

const back = () => backWithin('/inbox');
/** The academy's packages list: the open package is there to pay or cancel. */
const openPackages = () => router.push('/more/money/subscriptions');

/** The save error (an open package to pay, cancel or start after), then saved or the button. */
export function SaveFooter({ save, studentId, canSave, onStartFrom, onSubmit }: SaveFooterProps) {
  return (
    <>
      {save.isError ? (
        <OpenPackageError
          error={save.error}
          text={subscribeErrorText(save.error, 'save')}
          onOpen={openPackages}
          onStartFrom={onStartFrom}
          cancelUnpaid={{
            cancel: adminCancelPackage,
            stale: [['students', studentId], pathKey('/subscriptions')],
            onDone: save.reset,
          }}
        />
      ) : null}
      {save.isSuccess ? (
        <SavedPanel onBack={back} />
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
