import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { bioFlags } from '../../biometric/core/flags';
import { DEVICE_KEY, PUSH_OPT_OUT_KEY, TOKEN_KEY } from '../../push/device-key';
import { FULL_SCREEN_ASKED_KEY } from '../../push/lesson-call/foreground/full-screen-ask';
import { ASKED_KEY } from '../../push/permission';
import { deviceMemory } from '../../room/native/device-memory';
import { APPEARANCE_KEY } from '../appearance/appearance';
import { cacheKey } from '../i18n/i18n-overrides';
import { RELOAD_KEY } from '../i18n/locale-switch';
import { persister } from '../query/query-client';

// Another name here means that installed phones no longer find what they saved.

jest.unmock('../i18n/i18n-overrides');
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

beforeEach(() => AsyncStorage.clear());

test.each([
  [TOKEN_KEY, 'push.token'],
  [DEVICE_KEY, 'push.deviceKey'],
  [PUSH_OPT_OUT_KEY, 'push.optOut'],
  [ASKED_KEY, 'push.asked'],
  [FULL_SCREEN_ASKED_KEY, 'lessonCall.fullScreenAsked'],
  [APPEARANCE_KEY, 'appearance'],
  [RELOAD_KEY, 'ab.locale.reload'],
  [cacheKey('ar'), 'ab.i18n.overrides.ar'],
  [cacheKey('en'), 'ab.i18n.overrides.en'],
])('%s keeps its name', (name, saved) => {
  expect(name).toBe(saved);
});

test('the saved answers and the room choices keep their names', async () => {
  await deviceMemory.save({ mic: true, cam: false });
  await expect(AsyncStorage.getItem('ab.room.devices')).resolves.not.toBeNull();
  await AsyncStorage.setItem('ab-query-cache', '{}');
  await persister.removeClient();
  await expect(AsyncStorage.getAllKeys()).resolves.toEqual(['ab.room.devices']);
});

test('the fingerprint lock keeps its two names in the keystore', async () => {
  const store = jest.mocked(SecureStore);
  const flags = bioFlags(Promise.resolve({ store, auth: null, haptics: null }));
  await flags.setEnabled(true);
  await flags.setDeclined();
  const names = store.setItemAsync.mock.calls.map(([name]) => name);
  expect(names).toEqual(['ab.biometric.enabled', 'ab.biometric.declined']);
});
