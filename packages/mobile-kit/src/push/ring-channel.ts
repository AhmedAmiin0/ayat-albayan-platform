import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t } from '../lib/i18n/i18n';

// docs/76 §4 approach A: the lesson ring is a loud Android channel made by JS (no native change):
// one default sound played as an alarm, a vibration under a second, never looping.

/** = apps/api expo-push.ts RING_CHANNEL; the API names it only for phones that reported it. */
export const RING_CHANNEL = 'lesson_ring';
/** = apps/api expo-push.ts ATTEND_CATEGORY: the two buttons on the ask and the rings. */
export const ATTEND_CATEGORY = 'lesson_attend';
export const ATTEND_YES = 'attend_yes';
export const ATTEND_NO = 'attend_no';

/** 600 ms in all: the owner asked for a short ring, never a long one. */
const SHORT_BUZZ = [0, 250, 100, 250];

async function makeRingChannel(): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(RING_CHANNEL, {
    name: t.mobile.ringChannel,
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
    enableVibrate: true,
    vibrationPattern: SHORT_BUZZ,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
  });
  return (await Notifications.getNotificationChannelAsync(RING_CHANNEL)) !== null;
}

/** Android only: true once the phone has the channel, so the API may name it. Never throws. */
export async function ensureRingChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return makeRingChannel().catch(() => false);
}

const OPENS = { opensAppToForeground: true };

/** «سأحضر» / «لن أحضر» on the banner, both opening the app: nothing answers on the lock screen. */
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
