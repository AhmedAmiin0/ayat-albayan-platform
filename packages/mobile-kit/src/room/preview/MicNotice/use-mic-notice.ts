import { Linking } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import type { MicProblem } from '../../model/mic.types';
import { useAnnounce } from '../../screen/use-announce';
import type { MicNoticeProps } from './MicNotice.types';

const M = t.mobileRoom.mic;

interface Fix {
  message: string;
  label: string;
  /** Asking again shows nothing any more, so the button goes to the phone's settings. */
  settings?: true;
}

const FIXES: Record<MicProblem, Fix> = {
  denied: { message: M.denied, label: M.allow },
  blocked: { message: M.blocked, label: t.mobileRoom.permission.openSettings, settings: true },
  failed: { message: M.failed, label: t.common.retry },
};

export function useMicNotice({ problem, onFix }: MicNoticeProps) {
  const { message, label, settings } = FIXES[problem];
  useAnnounce(message);
  return { message, label, fix: settings ? () => void Linking.openSettings() : onFix };
}
