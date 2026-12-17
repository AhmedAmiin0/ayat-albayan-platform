import { Platform } from 'react-native';
import { noStore } from './store.none.adapter';
import { playStore } from './store.play.adapter';
import type { StoreAdapterKey, StorePort } from './store.port';

const ADAPTERS: Readonly<Record<StoreAdapterKey, StorePort>> = { play: playStore, none: noStore };

/** The minimum is a Play Console build number: only a release Android build is counted. */
const releaseKey = (): StoreAdapterKey =>
  Platform.select<StoreAdapterKey>({ android: 'play', default: 'none' });

export const storePort = (key: StoreAdapterKey = __DEV__ ? 'none' : releaseKey()): StorePort =>
  ADAPTERS[key];
