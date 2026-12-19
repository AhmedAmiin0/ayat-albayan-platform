import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { APPEARANCE_KEY } from '../../../../lib/appearance/appearance';
import { readCallViewer } from '../call-viewer';

const phone = (scheme: 'light' | 'dark' | null) =>
  jest.spyOn(Appearance, 'getColorScheme').mockReturnValue(scheme);

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('the app’s saved dark wins over a light phone', async () => {
  await AsyncStorage.setItem(APPEARANCE_KEY, 'dark');
  phone('light');
  await expect(readCallViewer()).resolves.toMatchObject({ scheme: 'dark' });
});

test('auto follows a dark phone; a phone with no answer is light', async () => {
  await AsyncStorage.setItem(APPEARANCE_KEY, 'auto');
  phone('dark');
  await expect(readCallViewer()).resolves.toMatchObject({ scheme: 'dark' });
  phone(null);
  await expect(readCallViewer()).resolves.toMatchObject({ scheme: 'light' });
});

test('the language this run booted in and the viewer’s zone', async () => {
  phone(null);
  await expect(readCallViewer()).resolves.toEqual({
    scheme: 'light',
    locale: 'ar',
    timeZone: 'Asia/Riyadh',
  });
});
