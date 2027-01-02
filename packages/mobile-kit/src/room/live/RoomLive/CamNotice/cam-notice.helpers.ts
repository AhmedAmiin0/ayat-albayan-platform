import { Platform } from 'react-native';
import { z } from 'zod';
import { t } from '../../../../lib/i18n/i18n';
import { micProblem } from '../../../model/mic';
import type { CamNoticeProps } from './CamNotice.types';

const fixes = z
  .record(
    micProblem,
    z.object({
      message: z.string(),
      label: z.string(),
      /** Asking again shows nothing any more, so the button goes to the phone's settings. */
      settings: z.boolean(),
    }),
  )
  .readonly();

/** Read when it shows: `t` gets the admins' overrides after this module loads. */
function fixesNow() {
  const { cam, permission: P } = t.mobileRoom;
  // Android opens the app's page, where the camera is one step further; iOS shows it there.
  const blocked = Platform.OS === 'android' ? P.camBlockedRoom : P.camBlockedIos;
  return fixes.decode({
    denied: { message: P.camDenied, label: P.allowCam, settings: false },
    blocked: { message: blocked, label: P.openSettings, settings: true },
    failed: { message: cam.failed, label: t.common.retry, settings: false },
  });
}

/** Its line and the one tap that helps. */
export function camNoticeView({ off, onFix, onSettings }: Omit<CamNoticeProps, 'onClose'>) {
  const { message, label, settings } = fixesNow()[off.problem];
  const { trying, opening } = t.mobileRoom.cam;
  return {
    message,
    label: off.trying ? trying : label,
    spoken: off.trying ? opening : undefined,
    onFix: settings ? onSettings : onFix,
  };
}
