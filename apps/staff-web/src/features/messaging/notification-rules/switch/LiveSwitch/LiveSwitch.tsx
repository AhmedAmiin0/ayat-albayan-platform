import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import { failureText, fillText } from '@/features/messaging/notification-rules/rule-text';
import { EssentialOffDialog } from '@/features/messaging/notification-rules/switch/EssentialOffDialog';
import { RuleSwitchInput } from '@/features/messaging/notification-rules/switch/RuleSwitchInput';
import type { LiveSwitchProps } from './LiveSwitch.types';
import { useLiveSwitch } from './use-live-switch';

/** The switch saves at once after its confirmation. */
export function LiveSwitch({ entry, row }: LiveSwitchProps) {
  const { name, asking, failed, reach, change, close } = useLiveSwitch({ entry, row });
  return (
    <>
      <RuleSwitchInput
        checked={row.rule.enabled}
        label={fillText(t.notificationRules.switchName, { name })}
        disabled={row.saving}
        onChange={change}
      />
      {asking === 'family-on' && (
        <ConfirmSwitchDialog
          title={fillText(t.notificationRules.familyOn.title, { name })}
          description={reach}
          yes={t.notificationRules.familyOn.yes}
          onYes={() => row.setEnabled({ on: true, onDone: close })}
          onClose={close}
          pending={row.saving}
          failed={failed}
        />
      )}
      {asking === 'family-off' && (
        <ConfirmSwitchDialog
          title={fillText(t.notificationRules.familyOff.title, { name })}
          description={t.notificationRules.familyOff.body}
          yes={t.notificationRules.familyOff.yes}
          onYes={() => row.setEnabled({ on: false, onDone: close })}
          onClose={close}
          pending={row.saving}
          failed={failed}
        />
      )}
      {asking === 'essential-off' && (
        <EssentialOffDialog
          name={name}
          pending={row.saving}
          error={row.failure ? failureText(row.failure) : null}
          onYes={(confirmText) => row.setEnabled({ on: false, confirmText, onDone: close })}
          onClose={close}
        />
      )}
    </>
  );
}
