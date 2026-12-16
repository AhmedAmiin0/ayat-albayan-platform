import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import type { ClearSecretDialogProps } from './ClearSecretDialog.types';
import { useClearSecretDialog } from './use-clear-secret-dialog';

/** Removing a saved secret asks first: the linked numbers stop using it. */
export function ClearSecretDialog(props: ClearSecretDialogProps) {
  const { title, text, clear, pending, failed } = useClearSecretDialog(props);
  return (
    <ConfirmSwitchDialog
      title={title}
      description={text}
      yes={t.metaApps.secrets.clear}
      onYes={clear}
      onClose={props.onClose}
      pending={pending}
      failed={failed}
    />
  );
}
