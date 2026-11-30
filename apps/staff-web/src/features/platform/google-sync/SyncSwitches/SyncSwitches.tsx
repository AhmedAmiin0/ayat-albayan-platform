import { FormAlert, t } from '@ab/web-kit';
import { GoogleBlock } from '@/features/platform/google-sync/GoogleBlock';
import { LiveConfirmDialog } from '@/features/platform/google-sync/connection/LiveConfirmDialog';
import { ModeControl } from '@/features/platform/google-sync/connection/ModeControl';
import { WindowDaysField } from '@/features/platform/google-sync/WindowDaysField';
import { EnableConfirmDialog } from './EnableConfirmDialog';
import { EnabledRow } from './EnabledRow';
import type { SyncSwitchesProps } from './SyncSwitches.types';
import { useSyncSwitches } from './use-sync-switches';

/** ON asks first, naming its targets in live mode; OFF is immediate. */
export function SyncSwitches({ status, onNote }: SyncSwitchesProps) {
  const { save, look, showError, enable, disable, ask, cancel } = useSyncSwitches({
    status,
    onNote,
  });
  return (
    <GoogleBlock title={t.googleSync.switches.title}>
      <EnabledRow
        on={status.settings.enabled}
        pending={save.isPending}
        onAsk={ask}
        onDisable={disable}
      />
      <ModeControl status={status} save={save} />
      <WindowDaysField value={status.settings.window_days} save={save} />
      {showError && <FormAlert>{t.googleSync.common.saveError}</FormAlert>}
      {look === 'live' && (
        <LiveConfirmDialog
          status={status}
          pending={save.isPending}
          failed={save.isError}
          onCancel={cancel}
          onConfirm={enable}
        />
      )}
      {look === 'plain' && (
        <EnableConfirmDialog
          pending={save.isPending}
          failed={save.isError}
          onCancel={cancel}
          onConfirm={enable}
        />
      )}
    </GoogleBlock>
  );
}
