import { Platform } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { CamNoticeProps } from './CamNotice.types';

/** Its line and the one tap that helps; read when it shows, after the admins' overrides. */
export function camNoticeView({ off, onFix, onSettings }: Omit<CamNoticeProps, 'onClose'>) {
  const P = t.mobileRoom.permission;
  // Android opens the app's page, where the camera is one step further; iOS shows it there.
  const blocked = Platform.OS === 'android' ? P.camBlockedRoom : P.camBlockedIos;
  const views = {
    denied: { message: P.camDenied, label: P.allowCam, onFix },
    blocked: { message: blocked, label: P.openSettings, onFix: onSettings },
  };
  return views[off.problem];
}
