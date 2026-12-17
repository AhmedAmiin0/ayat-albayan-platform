import * as Application from 'expo-application';
import { Linking, Platform } from 'react-native';
import { storePort } from '../store.registry';

jest.mock('expo-application', () => ({
  nativeBuildVersion: '12',
  applicationId: 'com.ayatalbayan.admin',
}));

const os = Platform.OS;
const dev = __DEV__;
afterEach(() => {
  Platform.OS = os;
  Object.assign(globalThis, { __DEV__: dev });
  Object.assign(Application, { nativeBuildVersion: '12' });
});

test('play reads the versionCode the binary was built with', () => {
  expect(storePort('play').build()).toBe(12);
});

test.each([null, '', 'abc', '1.0.0'])('a versionCode that is no whole number (%p) is unknown', (code) => {
  Object.assign(Application, { nativeBuildVersion: code });
  expect(storePort('play').build()).toBeNull();
});

test('play opens the app page on Google Play', async () => {
  const opened = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await storePort('play').open();
  expect(opened).toHaveBeenCalledWith(
    'https://play.google.com/store/apps/details?id=com.ayatalbayan.admin',
  );
});

test('a page the platform cannot open rejects, for the caller to log', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no store'));
  await expect(storePort('play').open()).rejects.toThrow('no store');
});

test('only a release Android build counts its build', () => {
  Object.assign(globalThis, { __DEV__: false });
  Platform.OS = 'android';
  expect(storePort().build()).toBe(12);
  Platform.OS = 'ios';
  expect(storePort().build()).toBeNull();
  Object.assign(globalThis, { __DEV__: true });
  Platform.OS = 'android';
  expect(storePort().build()).toBeNull();
});
