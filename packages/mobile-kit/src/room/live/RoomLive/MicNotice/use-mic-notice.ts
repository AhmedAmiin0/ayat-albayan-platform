import { Platform } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { MicOff } from '../../../model/mic.types';
import { useAnnounce } from '../../../screen/use-announce';
import type { MicNoticeProps } from './MicNotice.types';

const M = t.mobileRoom.mic;

interface Fix {
  message: () => string;
  label: string;
  /** Asking again shows nothing any more, so the button goes to the phone's settings. */
  settings?: true;
}

const FIXES: Record<MicOff['problem'], Fix> = {
  denied: { message: () => M.denied, label: M.allow },
  blocked: {
    // Android opens the app's page, where the microphone is one step further; iOS shows it there.
    message: () => (Platform.OS === 'android' ? M.blockedAndroid : M.blocked),
    label: t.mobileRoom.permission.openSettings,
    settings: true,
  },
  failed: { message: () => M.failed, label: t.common.retry },
  off: { message: () => M.off, label: M.turnOn },
};

export function useMicNotice({ off, onFix, onSettings }: MicNoticeProps) {
  const fix = FIXES[off.problem];
  const message = fix.message();
  useAnnounce(message, off.said);
  return {
    message,
    label: off.trying ? M.trying : fix.label,
    fix: fix.settings ? onSettings : onFix,
  };
}
