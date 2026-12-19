import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, type AlertButton } from 'react-native';
import { fakePort } from '../../../../testing/lesson-call.builder';
import { askFullScreenOnce, FULL_SCREEN_ASKED_KEY } from '../full-screen-ask';

let alert: jest.SpyInstance;
const buttons = (): AlertButton[] => alert.mock.calls[0]?.[2] ?? [];

beforeEach(async () => {
  await AsyncStorage.clear();
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

test('Android 14+ without the permission: explains once, and «open settings» opens it', async () => {
  const port = fakePort();
  port.canFullScreen.mockResolvedValue(false);
  await askFullScreenOnce(port);
  expect(alert).toHaveBeenCalledWith(
    'اسمح بشاشة المكالمة',
    expect.stringContaining('الإشعارات بملء الشاشة'),
    expect.any(Array),
  );
  expect(buttons().map((b) => b.text)).toEqual(['لاحقًا', 'افتح الإعدادات']);
  buttons()[1]?.onPress?.();
  expect(port.openFullScreenSettings).toHaveBeenCalled();
  await askFullScreenOnce(port);
  expect(alert).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem(FULL_SCREEN_ASKED_KEY)).toBe('1');
});

test('«later» opens nothing', async () => {
  const port = fakePort();
  port.canFullScreen.mockResolvedValue(false);
  await askFullScreenOnce(port);
  buttons()[0]?.onPress?.();
  expect(port.openFullScreenSettings).not.toHaveBeenCalled();
});

test('never asks with the permission granted (or below Android 14), nor without the module', async () => {
  await askFullScreenOnce(fakePort());
  await askFullScreenOnce({ ...fakePort(), available: false, canFullScreen: async () => false });
  expect(alert).not.toHaveBeenCalled();
});

test('unreadable storage: no ask rather than a nag on every start', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('io'));
  const port = fakePort();
  port.canFullScreen.mockResolvedValue(false);
  await askFullScreenOnce(port);
  expect(alert).not.toHaveBeenCalled();
});
