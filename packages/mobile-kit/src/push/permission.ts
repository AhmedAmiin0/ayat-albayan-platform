import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { deviceNowMs } from '@ab/client-core';
import { Alert } from 'react-native';
import { t } from '../lib/i18n/i18n';

/** When the rationale was last shown (epoch ms), whatever the answer. */
export const ASKED_KEY = 'push.asked';
/** Declining means later, not never: the rationale comes back a week on. */
export const ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000;

async function askedRecently(): Promise<boolean> {
  const at = Number(await AsyncStorage.getItem(ASKED_KEY)); // null → 0; the old '1' → long ago
  return deviceNowMs() - at < ASK_AGAIN_MS;
}

/** Do the phone's own settings let this app show notifications? Asks the person nothing. */
export const pushAllowed = async (): Promise<boolean> =>
  (await Notifications.getPermissionsAsync()).granted;

/** Neither OS prompt takes custom text, so the app's reason comes first, in our own alert. */
function confirmRationale(rationale: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      t.mobile.pushTitle,
      rationale,
      [
        { text: t.mobile.pushLater, style: 'cancel', onPress: () => resolve(false) },
        { text: t.mobile.pushAllow, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/**
 * true when notifications are allowed. Already granted → true without asking. Otherwise, only if
 * we haven't asked this week and the OS still lets us: the rationale, then the system prompt
 * (R-MOB-01). Once the system prompt is refused, the OS stops us; the phone's settings remain.
 */
export async function ensurePushPermission(rationale: string): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain || (await askedRecently())) return false;
  await AsyncStorage.setItem(ASKED_KEY, String(deviceNowMs()));
  if (!(await confirmRationale(rationale))) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}
