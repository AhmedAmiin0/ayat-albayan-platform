import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import { queuedText } from '@/features/messaging/messaging/ServerGateNote';
import type { EnableDialogProps } from './EnableDialog.types';

const s = t.templates.settings;

export function EnableDialog({
  gate,
  crmDone,
  pending,
  failed,
  onYes,
  onClose,
}: EnableDialogProps) {
  return (
    <ConfirmSwitchDialog
      title={s.enableTitle}
      description={s.enableConfirm}
      yes={s.enableYes}
      onYes={onYes}
      onClose={onClose}
      pending={pending}
      failed={failed}
    >
      {gate && (
        <p className="text-sm font-semibold text-ink">
          {queuedText(gate.queued)} {gate.queued > 0 ? s.queuedGoOut : ''}
        </p>
      )}
      {!crmDone && <p className="mt-2 text-sm text-ink-2">{s.crmWarning}</p>}
    </ConfirmSwitchDialog>
  );
}
