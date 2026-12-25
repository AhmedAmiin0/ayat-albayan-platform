import { Linking } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { CameraOffIcon, MicOffIcon } from '../../../ui';
import type { Refusal } from '../../model/mic.types';
import type { PreviewNoticeProps } from './PreviewNotice.types';

const P = t.mobileRoom.permission;
const M = t.mobileRoom.mic;

/** Only Android refuses before joining (docs/35 §3), so `blocked` names its settings' steps. */
const WORDS: Record<Refusal['devices'], Record<Refusal['why'] | 'allow', string>> = {
  mic: { denied: M.denied, blocked: M.blockedAndroid, allow: M.allow },
  cam: { denied: P.camDenied, blocked: P.camBlocked, allow: P.allowCam },
  both: { denied: P.bothDenied, blocked: P.bothBlocked, allow: P.allowBoth },
};

/** Its line, its icon, and the one tap that helps. */
export function refusalView({ refusal, onAllow }: PreviewNoticeProps) {
  const words = WORDS[refusal.devices];
  const fix =
    refusal.why === 'blocked'
      ? { label: P.openSettings, onPress: () => void Linking.openSettings() }
      : { label: words.allow, onPress: onAllow };
  return {
    line: words[refusal.why],
    Icon: refusal.devices === 'cam' ? CameraOffIcon : MicOffIcon,
    fix,
  };
}
