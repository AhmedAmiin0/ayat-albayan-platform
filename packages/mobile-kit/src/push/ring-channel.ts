import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t } from '../lib/i18n/i18n';

// docs/76 §4 approach A: the lesson ring is a loud Android channel made by JS (no native change):
// one default sound on the ringer stream, three hard buzzes, never looping. Silent mode and
// Do Not Disturb mute it like a call. Android fixes all of this when the phone first makes it.

/** = apps/api expo-push.ts RING_CHANNEL; the API names it only for phones that reported it. */
export const RING_CHANNEL = 'lesson_ring';
/** = apps/api expo-push.ts ATTEND_CATEGORY: the two buttons on the ask and the rings. */
export const ATTEND_CATEGORY = 'lesson_attend';
export const ATTEND_YES = 'attend_yes';
export const ATTEND_NO = 'attend_no';

/** Three long buzzes, about 2 s in all: a hard vibration that still never becomes a long ring. */
const HARD_BUZZ = [0, 600, 150, 600, 150, 600];

async function makeRingChannel(): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(RING_CHANNEL, {
    name: t.mobile.ringChannel,
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.NOTIFICATION_RINGTONE,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
    enableVibrate: true,
    vibrationPattern: HARD_BUZZ,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
  });
  return (await Notifications.getNotificationChannelAsync(RING_CHANNEL)) !== null;
}

/** Android only: true once the phone has the channel, so the API may name it. Never throws. */
export async function ensureRingChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return makeRingChannel().catch(() => false);
}

const OPENS = { opensAppToForeground: true };
const ATTEND_BUTTONS: readonly string[] = [ATTEND_YES, ATTEND_NO];

type Tap = Notifications.NotificationResponse;

/**
 * Android cancels a banner on a body tap only: after either button the answered ask or ring would
 * stay in the shade with its buttons. Never throws.
 */
export async function dismissAttendTap(tap: Tap | null): Promise<void> {
  if (!tap || !ATTEND_BUTTONS.includes(tap.actionIdentifier)) return;
  try {
    await Notifications.dismissNotificationAsync(tap.notification.request.identifier);
  } catch {
    // Already gone, or no native module (Expo Go): nothing left to take away.
  }
}

/** The attend and decline buttons on the banner both open the app: none answers on its own. */
export async function ensureAttendCategory(): Promise<void> {
  try {
    await Notifications.setNotificationCategoryAsync(ATTEND_CATEGORY, [
      { identifier: ATTEND_YES, buttonTitle: t.mobile.attendYes, options: OPENS },
      { identifier: ATTEND_NO, buttonTitle: t.mobile.attendNo, options: OPENS },
    ]);
  } catch {
    // Buttons are best effort (docs/76 §5): a tap on the banner still opens the lesson.
  }
}
