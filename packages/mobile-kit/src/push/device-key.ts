import AsyncStorage from '@react-native-async-storage/async-storage';
import { pushTokenCalls } from '@ab/client-core';
import { academyKey, deviceKey } from '@ab/core';
import { ApiError, call } from '../lib/http/api';
import type { CallFacts } from './lesson-call/lesson-call.types';
import { silencePush } from './silence-push';

/** The token this device put on the profile, so sign-out removes exactly it (survives restarts). */
export const TOKEN_KEY = academyKey('pushToken');
/**
 * The key the API handed this device with its last registration (migration 720). It proves to the
 * API that a PUT comes from this very phone, so a token bound to someone else's live session moves
 * only for it (a handed-over phone); sign-out keeps it. Never the token alone.
 */
export const DEVICE_KEY = academyKey('pushDeviceKey');

/** PUT and DELETE /me/push-tokens on the app's api client. */
export const pushTokens = pushTokenCalls(call);

/** The device facts PUT /me/push-tokens carries beside the Expo token. */
interface DeviceFacts {
  devicePushToken?: string | undefined;
  /** docs/76 §5: only a phone with the lesson_ring channel says so; the API rings default else. */
  ringChannel?: boolean;
  /** docs/79 §3: only a build with the lesson call module says so. */
  call?: CallFacts | undefined;
}

/** The PUT body: the key, the FCM / APNs token, the ring channel and the call screen if known. */
const bodyOf = (token: string, heldKey: string | null, facts: DeviceFacts) => ({
  token,
  ...(heldKey ? { deviceKey: heldKey } : {}),
  ...(facts.devicePushToken ? { devicePushToken: facts.devicePushToken } : {}),
  ...(facts.ringChannel ? { ringChannel: true } : {}),
  ...facts.call,
});

/**
 * PUT /me/push-tokens with this device's key and, when known, the FCM / APNs token behind the Expo
 * token, then keeps the token and the key answered. A 409 is the token still bound to another
 * person's live session (an old phone whose sign-out never reached the API, without its key): the
 * OS stops delivering here (silencePush), so this phone never shows that person's alerts; the next
 * start asks again. Other failures throw (registerPush says why).
 */
export async function putPushToken(token: string, facts: DeviceFacts = {}): Promise<void> {
  const heldKey = await AsyncStorage.getItem(DEVICE_KEY);
  let res: { deviceKey: string };
  try {
    res = await pushTokens.add(bodyOf(token, heldKey, facts));
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
    await silencePush();
    return;
  }
  await AsyncStorage.setItem(TOKEN_KEY, token);
  await AsyncStorage.setItem(DEVICE_KEY, res.deviceKey);
}

// docs/50 §6: off keeps this device out of pushes across restarts; the staff app never sets it.

export const PUSH_OPT_OUT_KEY = deviceKey('pushOptOut');

/** Has the person switched pushes off on this device? Unreadable storage counts as «on». */
export async function pushOptedOut(): Promise<boolean> {
  return (await AsyncStorage.getItem(PUSH_OPT_OUT_KEY).catch(() => null)) === '1';
}

const WRITE: Record<'on' | 'off', () => Promise<void>> = {
  on: () => AsyncStorage.removeItem(PUSH_OPT_OUT_KEY),
  off: () => AsyncStorage.setItem(PUSH_OPT_OUT_KEY, '1'),
};

/** Remembers the switch (registerPush then skips this device while it is off). */
export function setPushOptOut(off: boolean): Promise<void> {
  return WRITE[off ? 'off' : 'on']();
}
