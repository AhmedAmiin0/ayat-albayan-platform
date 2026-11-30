import { ConfirmSwitchDialog } from '@ab/web-kit/components/ui/overlay/ConfirmSwitchDialog';
import type { Props } from './ChannelDeleteDialog.types';
import { a } from './channel-delete-dialog.helpers';

/** It goes for every participant and cannot be undone. */
export function ChannelDeleteDialog({ moderator, pending, onConfirm, onClose }: Props) {
  return (
    <ConfirmSwitchDialog
      title={a.deleteTitle}
      description={moderator ? a.moderateBody : a.deleteBody}
      yes={a.deleteConfirm}
      onYes={onConfirm}
      onClose={onClose}
      pending={pending}
      failed={false}
    />
  );
}
