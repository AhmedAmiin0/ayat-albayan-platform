import * as Updates from 'expo-updates';
import { expoUpdates } from '../updates.expo.adapter';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  isEmbeddedLaunch: false,
  updateId: '9f3c2a17-aaaa-4bbb-8ccc-1234567890ab',
  createdAt: new Date('2026-11-28T09:30:00Z'),
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '0.8.0', android: { versionCode: 7 } } },
}));

const lib = jest.mocked(Updates);
const check = (isAvailable: boolean, isRollBackToEmbedded = false) =>
  lib.checkForUpdateAsync.mockResolvedValueOnce({ isAvailable, isRollBackToEmbedded } as never);
const fetched = (isNew: boolean, isRollBackToEmbedded = false) =>
  lib.fetchUpdateAsync.mockResolvedValueOnce({ isNew, isRollBackToEmbedded } as never);

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(Updates, { isEnabled: true, isEmbeddedLaunch: false });
});

test('no newer update: nothing is downloaded', async () => {
  check(false);
  await expect(expoUpdates.fetchIfAvailable()).resolves.toBe('none');
  expect(lib.fetchUpdateAsync).not.toHaveBeenCalled();
});

test('a newer update is downloaded and reported ready', async () => {
  check(true);
  fetched(true);
  await expect(expoUpdates.fetchIfAvailable()).resolves.toBe('ready');
});

test('a download that brought nothing new is not ready', async () => {
  check(true);
  fetched(false);
  await expect(expoUpdates.fetchIfAvailable()).resolves.toBe('none');
});

test('a rollback to the embedded bundle is applied like an update', async () => {
  check(false, true);
  fetched(false, true);
  await expect(expoUpdates.fetchIfAvailable()).resolves.toBe('ready');
});

test('updates disabled (a development build): no call reaches the module', async () => {
  Object.assign(Updates, { isEnabled: false });
  await expect(expoUpdates.fetchIfAvailable()).resolves.toBe('none');
  expect(lib.checkForUpdateAsync).not.toHaveBeenCalled();
});

test('a network failure rejects, for the checker to swallow', async () => {
  lib.checkForUpdateAsync.mockRejectedValueOnce(new Error('Network request failed'));
  await expect(expoUpdates.fetchIfAvailable()).rejects.toThrow('Network request failed');
});

test('reload restarts the app; a refusal rejects', async () => {
  await expoUpdates.reload();
  expect(lib.reloadAsync).toHaveBeenCalledTimes(1);
  lib.reloadAsync.mockRejectedValueOnce(new Error('no reload'));
  await expect(expoUpdates.reload()).rejects.toThrow('no reload');
});

test('running the embedded bundle: its own id is not shown as a downloaded update', () => {
  Object.assign(Updates, { isEmbeddedLaunch: true });
  expect(expoUpdates.running().updateId).toBeNull();
});

test('running: the binary version and build, with the running update id and date', () => {
  expect(expoUpdates.running()).toEqual({
    version: '0.8.0',
    buildNumber: '7',
    updateId: '9f3c2a17-aaaa-4bbb-8ccc-1234567890ab',
    createdAt: new Date('2026-11-28T09:30:00Z'),
  });
});
