import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import { t } from '@ab/mobile-kit';
import { registerFamilyPush } from '@/push';

// R-MOB-01 with nothing of the registration faked but the phone itself.

jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } } },
}));
jest.mock('@ab/mobile-kit/push/live-session', () => ({ hasLiveSession: async () => true }));
jest.mock('expo-notifications', () => ({
  ...jest.requireActual('expo-notifications'),
  getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  setNotificationChannelAsync: jest.fn(async () => null),
  getNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => null),
}));

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('a family is asked for what reaches it, never with the staff app’s words', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const asked = jest.spyOn(Alert, 'alert').mockImplementation((_title, _reason, buttons) => {
    buttons?.[0]?.onPress?.();
  });
  await registerFamilyPush();

  const { rationale, channel } = t.familyApp.push;
  expect(asked.mock.calls.map(([, reason]) => reason)).toEqual([rationale]);
  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
    'default',
    expect.objectContaining({ name: channel }),
  );
  expect(rationale).not.toBe(t.mobile.pushRationale);
  expect(channel).not.toBe(t.mobile.pushChannel);
});
