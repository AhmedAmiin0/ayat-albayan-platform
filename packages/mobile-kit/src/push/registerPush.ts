import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { z } from 'zod';
import { ApiError } from '../lib/http/api';
import { t } from '../lib/i18n/i18n';
import { logWarning } from '../lib/log/log';
import { pushOptedOut, pushTokens, putPushToken, TOKEN_KEY } from './device-key';
import { hasLiveSession } from './live-session';
import { ensurePushPermission } from './permission';
import { silenceSettled } from './silence-push';

// R-MOB-01 registration. The API sends the pushes (common/push, one per event per admin);
// useNotificationHandling shows them in the foreground and opens their screen on a tap.

export { DEVICE_KEY, TOKEN_KEY } from './device-key';

/** Matches the expo-notifications config plugin's defaultChannel in app.json. */
export const ANDROID_CHANNEL = 'default';

const easExtra = z.object({ eas: z.object({ projectId: z.string().min(1) }) });

/** app.json `extra.eas.projectId` (EAS project @holdmycup/ayat-albayan-admin); null if unlinked. */
export function easProjectId(extra: unknown): string | null {
  const parsed = easExtra.safeParse(extra);
  return parsed.success ? parsed.data.eas.projectId : null;
}

/** Signed in with a live token, and pushes not switched off on this device (device-key). */
const mayRegister = async (): Promise<boolean> =>
  (await hasLiveSession()) && !(await pushOptedOut());

/** The EAS project to register under: a real device, a linked project and a pushable session. */
async function registrableProject(): Promise<string | null> {
  const projectId = Device.isDevice ? easProjectId(Constants.expoConfig?.extra) : null;
  if (!projectId) return null;
  // Never before authentication, nor while the device opt-out is on (docs/50 §6).
  return (await mayRegister()) ? projectId : null;
}

/** Android 13+ shows the permission prompt only once a channel exists. */
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
    name: t.mobile.pushChannel,
    importance: Notifications.AndroidImportance.HIGH,
  });
}

/**
 * A 403 is a role without notifications.push (sales, a classroom assistant): expected, so not
 * even a warning.
 */
const isForbidden = (error: unknown): boolean => error instanceof ApiError && error.status === 403;

/**
 * Push is a convenience: no error UI, and the next start registers again. A dev build says why
 * (an Android build without android.googleServicesFile never gets a token).
 */
function reportFailure(error: unknown): void {
  if (isForbidden(error) || !__DEV__) return;
  logWarning('registerPush', error);
}

/**
 * On every admin start: real device + EAS project + permission (re-asked weekly) → Expo push token
 * → PUT /me/push-tokens (idempotent). Best effort: Expo Go, offline or a refused prompt skip
 * silently and the next start tries again. Never throws.
 */
export async function registerPush(): Promise<void> {
  const projectId = await registrableProject();
  if (!projectId) return;
  try {
    await ensureAndroidChannel();
    if (!(await ensurePushPermission())) return;
    // A sign-out's OS unregister still running (slow network) would kill the token fetched next.
    await silenceSettled();
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await putPushToken(token);
  } catch (error) {
    reportFailure(error);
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
    // Kept locally, so the next sign-out retries.
  }
}
