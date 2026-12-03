import { ConfirmSwitchDialog, FormAlert, StatusChip, t } from '@ab/web-kit';
import { ServerGateNote } from '@/features/messaging/messaging/ServerGateNote';
import { CrmNote } from './CrmNote';
import { EnableDialog } from './EnableDialog';
import type { MessagingSwitchProps } from './MessagingSwitch.types';
import { SwitchButton } from './SwitchButton';
import { useMessagingSwitch } from './use-messaging-switch';

/** The only sending gate (docs/23: no env fuse); OFF applies before the next message is sent. */
export function MessagingSwitch({ settings }: MessagingSwitchProps) {
  const m = useMessagingSwitch({ settings });
  return (
    <div className="grid gap-3">
      <CrmNote done={settings.crm_cutover_done} />
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">{t.templates.settings.messagingEnabled}</span>
        <StatusChip {...m.chip} />
        <SwitchButton enabled={m.enabled} pending={m.saving} onAsk={m.ask} />
      </div>
      {m.gate && <ServerGateNote gate={m.gate} />}
      <p className="text-xs text-ink-3">{t.templates.settings.messagingEnabledHint}</p>
      {m.showError && <FormAlert>{t.common.error}</FormAlert>}
      {m.confirming === 'on' && (
        <EnableDialog
          gate={m.gate}
          crmDone={settings.crm_cutover_done}
          pending={m.saving}
          failed={m.failed}
          onYes={() => m.send(true)}
          onClose={m.close}
        />
      )}
      {m.confirming === 'off' && (
        <ConfirmSwitchDialog
          title={t.templates.settings.disableTitle}
          description={t.templates.settings.disableConfirm}
          yes={t.templates.settings.disableYes}
          onYes={() => m.send(false)}
          onClose={m.close}
          pending={m.saving}
          failed={m.failed}
        />
      )}
    </div>
  );
}
