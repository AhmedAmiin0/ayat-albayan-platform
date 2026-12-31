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

/** Keeps a line of one row over its least height: a hair under it the rows below stop shrinking. */
const ROUNDING = 1;

/**
 * The part with the line takes 30 % of the room at most and never gets lower than one line or than
 * the cross beside it; the share rows give way before it. The round buttons still leave the screen
 * where the least heights of all parts are more than the window has: on a small phone with a
 * request and the ring button from text at 1.3, in English at 1.15, and at any size after an
 * unanswered ring (docs/35 §3).
 */
export const lineBox = (fontScale: number) => ({
  paddingTop: space[3],
  paddingBottom: ROUNDING,
  maxHeight: '30%' as const,
  minHeight: space[3] + Math.max(shape.control.touch, type.lineHeight(type.size.sm) * fontScale),
});
