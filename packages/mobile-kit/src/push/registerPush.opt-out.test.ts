import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { setPushOptOut } from './device-key';
import { hasLiveSession } from './live-session';
import { registerPush, TOKEN_KEY } from './registerPush';
import { WORDS } from './push-words.fixture';
import { mockCall } from '@ab/testing/mock-call';

// docs/50 §6: device opt-out keeps registerPush away (no prompt, no token, no PUT).

const mockApi = mockCall();
jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } } },
}));
jest.mock('expo-notifications', () => ({
  getDevicePushTokenAsync: jest.fn(async () => ({ type: 'android', data: 'fcm-device-token' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[x]' })),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('./permission', () => ({ ensurePushPermission: jest.fn(async () => true) }));
jest.mock('./live-session', () => ({ hasLiveSession: jest.fn(async () => true) }));
jest.mock('../lib/http/api', () => ({
  ...jest.requireActual('../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

test('switched off on this device: no token is fetched and nothing is PUT', async () => {
  await setPushOptOut(true);
  await registerPush(WORDS);
  expect(Notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
  expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  expect(mockApi.writes()).toHaveLength(0);
});

test('on (the default, and always in the staff app): the token is PUT', async () => {
  await registerPush(WORDS);
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalled();
  expect(mockApi.writes()).toContainEqual({
    method: 'PUT',
    path: '/me/push-tokens',
    body: expect.objectContaining({ token: 'ExponentPushToken[x]' }),
  });
});

describe('switched off while offline: the server still holds this phone', () => {
  const TOKEN = 'ExponentPushToken[x]';
  const removed = () => mockApi.writes().map(({ method, path }) => `${method} ${path}`);
  const REMOVAL = `DELETE /me/push-tokens/${encodeURIComponent(TOKEN)}`;

  beforeEach(async () => {
    mockApi.reset('write');
    mockApi.onWrite(() => ({}));
    await AsyncStorage.setItem(TOKEN_KEY, TOKEN);
    await setPushOptOut(true);
  });

  test('the next start takes the phone off, once', async () => {
    await registerPush(WORDS);
    await registerPush(WORDS);
    expect(removed()).toEqual([REMOVAL]);
    expect(await AsyncStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  test('still offline: the start goes on, and the one after it tries again', async () => {
    mockApi.onWrite(async () => Promise.reject(new Error('offline')));
    await registerPush(WORDS);
    expect(await AsyncStorage.getItem(TOKEN_KEY)).toBe(TOKEN);
    mockApi.onWrite(() => ({}));
    await registerPush(WORDS);
    expect(removed()).toEqual([REMOVAL, REMOVAL]);
  });

  test('nobody signed in: nothing is sent without a session', async () => {
    jest.mocked(hasLiveSession).mockResolvedValueOnce(false);
    await registerPush(WORDS);
    expect(mockApi.writes()).toHaveLength(0);
  });
});
