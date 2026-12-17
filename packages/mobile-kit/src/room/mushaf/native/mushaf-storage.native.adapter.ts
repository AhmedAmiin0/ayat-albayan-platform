import type { MushafStorage } from '@ab/client-core/mushaf';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** The leader's page across an app restart; unreadable storage means nothing saved. */
export const nativeMushafStorage: MushafStorage = {
  getItem: (key) => AsyncStorage.getItem(key).catch(() => null),
  setItem: (key, value) => AsyncStorage.setItem(key, value).catch(() => undefined),
  removeItem: (key) => AsyncStorage.removeItem(key).catch(() => undefined),
};
