import { devicePushTokenSchema } from '@ab/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ApiError } from '../lib/http/api';
import { logWarning } from '../lib/log/log';
import { pushOptedOut, pushTokens, putPushToken, TOKEN_KEY } from './device-key';
import { callFactsOf } from './lesson-call/call-facts';
import { lessonCallPort } from './lesson-call/lesson-call.registry';
import { hasLiveSession } from './live-session';
import { ensureAttendCategory, ensureRingChannel } from './ring-channel';
import { ensurePushPermission } from './permission';
import type { PushWords } from './push-words.types';
import { silenceSettled } from './silence-push';

// R-MOB-01 registration. The API sends the pushes (common/push, one per event per admin);
// useNotificationHandling shows them in the foreground and opens their screen on a tap.

export { DEVICE_KEY, TOKEN_KEY } from './device-key';

/** Matches the expo-notifications config plugin's defaultChannel in app.json. */
export const ANDROID_CHANNEL = 'default';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** app.json `extra.eas.projectId` (EAS project @holdmycup/ayat-albayan-admin); null if unlinked. */
export function easProjectId(extra: unknown): string | null {
  const eas = isRecord(extra) ? extra['eas'] : undefined;
  const id = isRecord(eas) ? eas['projectId'] : undefined;
  return typeof id === 'string' && id ? id : null;
}

/**
 * Pushes are switched off on this device (device-key). A switch made offline left its token with
 * the server, which kept pushing here: that removal is made up for now.
 */
async function switchedOff(): Promise<boolean> {
  const off = await pushOptedOut();
  if (off) await unregisterPush();
  return off;
}

/** Signed in with a live token, and pushes not switched off on this device. */
const mayRegister = async (): Promise<boolean> =>
  (await hasLiveSession()) && !(await switchedOff());

/**
 * On every admin start: real device + EAS project + permission (re-asked weekly) → Expo push token →
 * PUT /me/push-tokens (idempotent). Best effort: Expo Go, offline or a refused prompt skip silently
 * and the next start tries again. Never throws. `words`: the app's own, in the reader's language.
 */
export async function registerPush(words: PushWords): Promise<void> {
  if (!Device.isDevice) return;
  const projectId = easProjectId(Constants.expoConfig?.extra);
  if (!projectId) return;
  // Never before authentication, nor while the device opt-out is on (docs/50 §6).
  if (!(await mayRegister())) return;
  try {
    if (Platform.OS === 'android') {
      // Android 13+ shows the permission prompt only once a channel exists.
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
        name: words.channel,
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const ringChannel = await ensureRingChannel();
    await ensureAttendCategory();
    if (!(await ensurePushPermission(words.rationale))) return;
    // A sign-out's OS unregister still running (slow network) would kill the token fetched next.
    await silenceSettled();
    // The mapping getExpoPushTokenAsync makes by default, done here so the API also gets the FCM /
    // APNs token behind the Expo token: a new one is a new device (migration 20261221000200).
    const device = await Notifications.getDevicePushTokenAsync();
    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId,
      devicePushToken: device,
    });
    const devicePushToken = devicePushTokenSchema.safeParse(device.data).data;
    const call = await callFactsOf(lessonCallPort());
    await putPushToken(token, { devicePushToken, ringChannel, call });
  } catch (error) {
    // Push is a convenience: no error UI. The next start registers again. A dev build says why
    // (an Android build without android.googleServicesFile never gets a token). A 403 is a role
    // without notifications.push (sales, a classroom assistant): expected, so not even a warning.
    if (error instanceof ApiError && error.status === 403) return;
    if (__DEV__) logWarning('registerPush', error);
  }
}

/**
 * Takes this device's token off the profile. Call it BEFORE supabase.auth.signOut(): the DELETE
 * needs the session's bearer. Never throws. When it fails (offline, timeout) sign-out also silences
 * the OS (silence-push); a session ended on the server drops the token too (migration 700).
 */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) return;
    await pushTokens.remove(token);
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    // Kept locally, so the next sign-out, or the next start while switched off, retries.
  }
}
