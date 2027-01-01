import AsyncStorage from '@react-native-async-storage/async-storage';
import { asyncStateStorage } from './state-storage.async.adapter';

afterEach(() => jest.restoreAllMocks());

test('keeps and reads a choice on the device', async () => {
  await asyncStateStorage.setItem('ab.test.choice', '{"a":1}');
  expect(await asyncStateStorage.getItem('ab.test.choice')).toBe('{"a":1}');
  await asyncStateStorage.removeItem('ab.test.choice');
  expect(await asyncStateStorage.getItem('ab.test.choice')).toBeNull();
});

test('unreadable or full storage keeps the default instead of failing the screen', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('locked'));
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('full'));
  expect(await asyncStateStorage.getItem('ab.test.choice')).toBeNull();
  await expect(asyncStateStorage.setItem('ab.test.choice', 'x')).resolves.toBeUndefined();
});
