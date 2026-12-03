import { Button, ConfirmSwitchDialog, t } from '@ab/web-kit';
import type { ClearSecretProps } from './ClearSecret.types';
import { useClearSecret } from './use-clear-secret';

/** Deleting a saved secret asks first. */
export function ClearSecret({ id, name, label, set }: ClearSecretProps) {
  const { confirming, clear, ask, close, confirm } = useClearSecret(id, name);
  const s = t.numbers.secret;
  return (
    <>
      {set && (
        <Button type="button" size="sm" variant="danger-quiet" onClick={ask}>
          {s.clear}
        </Button>
      )}
      {confirming && (
        <ConfirmSwitchDialog
          title={`${s.clear}: ${label}`}
          description={s.clearConfirm.replace('{{name}}', label)}
          yes={s.clear}
          onYes={confirm}
          onClose={close}
          pending={clear.isPending}
          failed={clear.isError}
        />
      )}
    </>
  );
}
