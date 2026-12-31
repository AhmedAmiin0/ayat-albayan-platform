import { deviceKey } from '@ab/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import type { LessonCallPort } from '../lesson-call.port';

/** Asked once per install: after that the person finds the switch in the phone's settings. */
export const FULL_SCREEN_ASKED_KEY = deviceKey('callFullScreenAsked');

/** Unreadable storage counts as asked: better no ask than one on every start. */
const askedBefore = async (): Promise<boolean> =>
  (await AsyncStorage.getItem(FULL_SCREEN_ASKED_KEY).catch(() => '1')) !== null;

const mayAsk = async (port: LessonCallPort): Promise<boolean> =>
  port.available && !(await askedBefore()) && !(await port.canFullScreen());

/**
 * Android 14+ may refuse full-screen intents (docs/79 §5): the call then rings as a heads-up with
 * the same two buttons. Explains why the call screen needs it, once, and opens the setting.
 */
export async function askFullScreenOnce(port: LessonCallPort): Promise<void> {
  if (!(await mayAsk(port))) return;
  await AsyncStorage.setItem(FULL_SCREEN_ASKED_KEY, '1').catch(() => undefined);
  const S = t.lessonCall.fullScreen;
  Alert.alert(S.title, S.body, [
    { text: S.later, style: 'cancel' },
    { text: S.open, onPress: () => port.openFullScreenSettings() },
  ]);
}
