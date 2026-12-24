import type { createScheduleView } from '@ab/client-core';
import AsyncStorage from '@react-native-async-storage/async-storage';

type StateStorage = Parameters<typeof createScheduleView>[0];

/** A device choice (list density, schedule view); unreadable storage keeps the default. */
export const asyncStateStorage: StateStorage = {
  getItem: (key) => AsyncStorage.getItem(key).catch(() => null),
  setItem: (key, value) => AsyncStorage.setItem(key, value).catch(() => undefined),
  removeItem: (key) => AsyncStorage.removeItem(key).catch(() => undefined),
};
