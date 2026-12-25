import { Platform } from 'react-native';
import { z } from 'zod';
import { t } from '../../../../lib/i18n/i18n';
import { shape, space, type } from '../../../../theme';
import { micOffWhy } from '../../../model/mic';

const fixes = z
  .record(
    micOffWhy,
    z.object({
      message: z.string(),
      label: z.string(),
      /** The label in full, where the button's is short. */
      spoken: z.string().optional(),
      /** Asking again shows nothing any more, so the button goes to the phone's settings. */
      settings: z.boolean(),
    }),
  )
  .readonly();

/** Read when it shows: `t` gets the admins' overrides after this module loads. */
export function fixesNow() {
  const { mic: M, permission: P } = t.mobileRoom;
  // Android opens the app's page, where the microphone is one step further; iOS shows it there.
  const blocked = Platform.OS === 'android' ? M.blockedAndroid : M.blocked;
  return fixes.decode({
    denied: { message: M.denied, label: M.allow, settings: false },
    blocked: { message: blocked, label: P.openSettings, settings: true },
    failed: { message: M.failed, label: t.common.retry, settings: false },
    off: { message: M.off, label: M.turnOn, spoken: M.turnOnSpoken, settings: false },
  });
}

/** Both parts of the card, one under the other. */
export const cardSide = { marginHorizontal: space[2], paddingHorizontal: space[3] };

/**
 * The part with the line takes 30 % of the room at most and never gets lower than one line or than
 * the cross beside it. In a full teacher's room on a small phone the people can lose their part
 * from text at 1.3, and with a request, at 2, the round buttons can leave the screen.
 */
export const lineBox = (fontScale: number) => ({
  paddingTop: space[3],
  maxHeight: '30%' as const,
  minHeight: space[3] + Math.max(shape.control.touch, type.lineHeight(type.size.sm) * fontScale),
});
