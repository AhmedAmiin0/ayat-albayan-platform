import { Button, ConfirmSwitchDialog, t } from '@ab/web-kit';
import type { ClearSecretProps } from './ClearSecret.types';
import { useClearSecret } from './use-clear-secret';

/** Deleting a saved secret asks first. */
export function ClearSecret({ id, name, label, set }: ClearSecretProps) {
  const { confirming, clear, ask, close, confirm } = useClearSecret(id, name);
  return (
    <>
      {set && (
        <Button type="button" size="sm" variant="danger-quiet" onClick={ask}>
          {t.numbers.secret.clear}
        </Button>
      )}
      {confirming && (
        <ConfirmSwitchDialog
          title={`${t.numbers.secret.clear}: ${label}`}
          description={t.numbers.secret.clearConfirm.replace('{{name}}', label)}
          yes={t.numbers.secret.clear}
          onYes={confirm}
          onClose={close}
          pending={clear.isPending}
          failed={clear.isError}
        />
      )}
    </>
  );
}
