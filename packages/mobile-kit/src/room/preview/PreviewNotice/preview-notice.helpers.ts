import { Linking } from 'react-native';
import { z } from 'zod';
import { t } from '../../../lib/i18n/i18n';
import { CameraOffIcon, MicOffIcon } from '../../../ui';
import { mediaRefusal, refusedDevices } from '../../model/mic';
import type { PreviewNoticeProps } from './PreviewNotice.types';

/** Only Android refuses before joining (docs/35 §3), so `blocked` names its settings' steps. */
const lines = z.record(z.enum([...mediaRefusal.options, 'allow']), z.string());
const words = z.record(refusedDevices, lines).readonly();

/** Read when it shows: `t` gets the admins' overrides after this module loads. */
function wordsNow() {
  const { mic: M, permission: P } = t.mobileRoom;
  return words.decode({
    mic: { denied: M.denied, blocked: M.blockedAndroid, allow: M.allow },
    cam: { denied: P.camDenied, blocked: P.camBlocked, allow: P.allowCam },
    both: { denied: P.bothDenied, blocked: P.bothBlocked, allow: P.allowBoth },
  });
}

/** Its line, its icon, and the one tap that helps. */
export function refusalView({ refusal, onAllow }: PreviewNoticeProps) {
  const now = wordsNow()[refusal.devices];
  const { openSettings } = t.mobileRoom.permission;
  const fix =
    refusal.why === 'blocked'
      ? { label: openSettings, onPress: () => void Linking.openSettings() }
      : { label: now.allow, onPress: onAllow };
  return {
    line: now[refusal.why],
    Icon: refusal.devices === 'cam' ? CameraOffIcon : MicOffIcon,
    fix,
  };
}
