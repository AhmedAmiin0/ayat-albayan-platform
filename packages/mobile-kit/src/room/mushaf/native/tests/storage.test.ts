import AsyncStorage from '@react-native-async-storage/async-storage';
import { nativeMushafStorage } from '../mushaf-storage.native.adapter';

afterEach(() => jest.restoreAllMocks());

test('keeps the leader page on the phone and drops it again', async () => {
  await nativeMushafStorage.setItem('lesson-L1', '{"p":3}');
  expect(await nativeMushafStorage.getItem('lesson-L1')).toBe('{"p":3}');
  await nativeMushafStorage.removeItem('lesson-L1');
  expect(await nativeMushafStorage.getItem('lesson-L1')).toBeNull();
});

test('unreadable or full storage reads as nothing saved and never throws', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('io'));
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('full'));
  jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('io'));
  await expect(nativeMushafStorage.getItem('k')).resolves.toBeNull();
  await expect(nativeMushafStorage.setItem('k', 'v')).resolves.toBeUndefined();
  await expect(nativeMushafStorage.removeItem('k')).resolves.toBeUndefined();
});
