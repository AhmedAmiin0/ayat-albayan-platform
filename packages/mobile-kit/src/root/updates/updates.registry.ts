import { expoUpdates } from './updates.expo.adapter';
import { noUpdates } from './updates.none.adapter';
import type { UpdatesAdapterKey, UpdatesPort } from './updates.port';

const ADAPTERS: Readonly<Record<UpdatesAdapterKey, UpdatesPort>> = {
  expo: expoUpdates,
  none: noUpdates,
};

/** Development never checks (Metro serves the JavaScript); a release build uses expo-updates. */
export const updatesPort = (key: UpdatesAdapterKey = __DEV__ ? 'none' : 'expo'): UpdatesPort =>
  ADAPTERS[key];
