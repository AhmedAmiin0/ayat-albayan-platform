import type { createInboxDensity } from '@ab/client-core';
import AsyncStorage from '@react-native-async-storage/async-storage';

type DensityStorage = Parameters<typeof createInboxDensity>[0];

/** The list density on this device; unreadable storage keeps the roomy list. */
export const asyncDensityStorage: DensityStorage = {
  getItem: (key) => AsyncStorage.getItem(key).catch(() => null),
  setItem: (key, value) => AsyncStorage.setItem(key, value).catch(() => undefined),
  removeItem: (key) => AsyncStorage.removeItem(key).catch(() => undefined),
};
