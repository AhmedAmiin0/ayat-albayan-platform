import { useState } from 'react';
import { useSaveSettings } from '@/features/platform/google-sync/use-save-settings';
import type { ConfirmLook, SyncSwitchesProps } from './SyncSwitches.types';

const lookOf = (live: boolean): ConfirmLook => (live ? 'live' : 'plain');

export function useSyncSwitches({ status, onNote }: SyncSwitchesProps) {
  const save = useSaveSettings(onNote);
  const [confirming, setConfirming] = useState(false);
  const cancel = () => setConfirming(false);
  const enable = () => save.mutate({ enabled: true }, { onSuccess: cancel });
  const disable = () => save.mutate({ enabled: false });
  const ask = () => {
    save.reset();
    setConfirming(true);
  };
  const look = confirming ? lookOf(status.settings.mode === 'live') : null;
  const showError = save.isError && !confirming;
  return { save, look, showError, enable, disable, ask, cancel };
}
