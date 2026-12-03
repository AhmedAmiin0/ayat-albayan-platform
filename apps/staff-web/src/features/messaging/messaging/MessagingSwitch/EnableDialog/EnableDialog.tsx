import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import { queuedText } from '@/features/messaging/messaging/ServerGateNote';
import type { EnableDialogProps } from './EnableDialog.types';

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
      title={t.templates.settings.enableTitle}
      description={t.templates.settings.enableConfirm}
      yes={t.templates.settings.enableYes}
      onYes={onYes}
      onClose={onClose}
      pending={pending}
      failed={failed}
    >
      {gate && (
        <p className="text-sm font-semibold text-ink">
          {queuedText(gate.queued)} {gate.queued > 0 ? t.templates.settings.queuedGoOut : ''}
        </p>
      )}
      {!crmDone && <p className="mt-2 text-sm text-ink-2">{t.templates.settings.crmWarning}</p>}
    </ConfirmSwitchDialog>
  );
}
