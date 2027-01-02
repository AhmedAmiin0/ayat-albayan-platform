import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { ApiError } from '../lib/http/api';
import { DEVICE_KEY, registerPush, TOKEN_KEY, unregisterPush } from './registerPush';
import { WORDS } from './push-words.fixture';
import { bySend, mockCall } from '@ab/testing/mock-call';

// Migration 720: the API hands each device a key that proves a later PUT comes from that same
// phone (a token bound to someone else's live session moves only with it).
const TOKEN = 'ExponentPushToken[x]';
const KEY = 'k'.repeat(43);
const mockFcm = 'fcm-device-token';
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
const mockSilence = jest.fn();
const mockSettled = jest.fn(async () => undefined);
jest.mock('./silence-push', () => ({
  silencePush: () => mockSilence(),
  silenceSettled: () => mockSettled(),
}));
jest.mock('./live-session', () => ({ hasLiveSession: jest.fn(async () => true) }));
jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proj-1' } } } },
}));
jest.mock('expo-notifications', () => ({
  getDevicePushTokenAsync: jest.fn(async () => ({ type: 'android', data: mockFcm })),
  getExpoPushTokenAsync: jest.fn(async () => ({ type: 'expo', data: 'ExponentPushToken[x]' })),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('./permission', () => ({ ensurePushPermission: jest.fn(async () => true) }));
jest.mock('../lib/http/api', () => ({
  ...jest.requireActual('../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

test('first registration: no key sent, the answered key kept', async () => {
  mockApiSend.mockResolvedValueOnce({ deviceKey: KEY });
  await registerPush(WORDS);
  const body = { token: TOKEN, devicePushToken: mockFcm };
  expect(mockApiSend).toHaveBeenCalledWith('PUT', '/me/push-tokens', body);
  expect(await AsyncStorage.getItem(DEVICE_KEY)).toBe(KEY);
});

test('later registrations send the kept key; sign-out keeps it (a handed-over phone proves itself)', async () => {
  await AsyncStorage.setItem(DEVICE_KEY, KEY);
  await AsyncStorage.setItem(TOKEN_KEY, TOKEN);
  mockApiSend.mockImplementation(async (method: unknown) =>
    method === 'PUT' ? { deviceKey: KEY } : undefined,
  );
  await unregisterPush();
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenLastCalledWith('PUT', '/me/push-tokens', {
    token: TOKEN,
    deviceKey: KEY,
    devicePushToken: mockFcm,
  });
  expect(await AsyncStorage.getItem(DEVICE_KEY)).toBe(KEY);
});

test('409 (another person’s live device): the OS stops delivering here, nothing kept, no warning', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockApiSend.mockRejectedValueOnce(new ApiError(409, { message: 'push_device_in_use' }));
  await expect(registerPush(WORDS)).resolves.toBeUndefined();
  expect(mockSilence).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem(TOKEN_KEY)).toBeNull();
  expect(await AsyncStorage.getItem(DEVICE_KEY)).toBeNull();
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

test('any other failure does not silence the device', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockApiSend.mockRejectedValueOnce(new ApiError(500));
  await expect(registerPush(WORDS)).resolves.toBeUndefined();
  expect(mockSilence).not.toHaveBeenCalled();
  warn.mockRestore();
});

test('a sign-out unregister still running is awaited before the token is fetched', async () => {
  let finish = (): void => undefined;
  mockSettled.mockReturnValueOnce(
    new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
  );
  mockApiSend.mockResolvedValueOnce({ deviceKey: KEY });
  const done = registerPush(WORDS);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(Notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
  expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  finish();
  await done;
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
});

test('the same device token goes to Expo, so the API fingerprints what Expo maps to', async () => {
  mockApiSend.mockResolvedValueOnce({ deviceKey: KEY });
  await registerPush(WORDS);
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
    projectId: 'proj-1',
    devicePushToken: { type: 'android', data: mockFcm },
  });
});

test('a device token that is not a usable string: the PUT goes without it', async () => {
  const device = jest.mocked(Notifications.getDevicePushTokenAsync);
  device.mockResolvedValueOnce({ type: 'web', data: { endpoint: 'https://push.example' } });
  device.mockResolvedValueOnce({ type: 'android', data: 'f'.repeat(4097) });
  mockApiSend.mockResolvedValueOnce({ deviceKey: KEY }).mockResolvedValueOnce({ deviceKey: KEY });
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenLastCalledWith('PUT', '/me/push-tokens', { token: TOKEN });
  await registerPush(WORDS);
  expect(mockApiSend).toHaveBeenLastCalledWith('PUT', '/me/push-tokens', {
    token: TOKEN,
    deviceKey: KEY,
  });
});

test('no device token (an APK without Firebase): no PUT, never throws', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const error = new Error('FirebaseApp is not initialized');
  jest.mocked(Notifications.getDevicePushTokenAsync).mockRejectedValueOnce(error);
  await expect(registerPush(WORDS)).resolves.toBeUndefined();
  expect(mockApiSend).not.toHaveBeenCalled();
  warn.mockRestore();
});
