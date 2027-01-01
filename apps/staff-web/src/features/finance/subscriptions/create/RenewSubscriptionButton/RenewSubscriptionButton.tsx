import { Button, Toast, t } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import type { RenewSubscriptionButtonProps } from './RenewSubscriptionButton.types';
import { useRenewSubscriptionButton } from './use-renew-subscription-button';

/** Renew any time the student has a package, prefilled from the last one. */
export function RenewSubscriptionButton({
  student,
  primary = false,
  children = (button) => button,
}: RenewSubscriptionButtonProps) {
  const renew = useRenewSubscriptionButton(student);
  return (
    <>
      {children(
        renew.offered ? (
          <Button
            type="button"
            variant={primary ? 'primary' : 'secondary'}
            disabled={renew.isPending}
            onClick={renew.open}
          >
            {t.students.renew}
          </Button>
        ) : null,
      )}
      {renew.isOpen && (
        <CreateSubscriptionDialog
          student={student}
          initial={renew.initial}
          onClose={renew.close}
          onSaved={renew.saved}
        />
      )}
      {renew.toast && <Toast message={renew.toast} onDismiss={renew.dismiss} />}
    </>
  );
}
