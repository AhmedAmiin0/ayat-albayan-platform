import * as Application from 'expo-application';
import { Linking } from 'react-native';
import { z } from 'zod';
import type { StorePort } from './store.port';

const versionCode = z.coerce.number().int().positive();
const PLAY_PAGE = 'https://play.google.com/store/apps/details?id=';

/** The https page, not market://: Play opens it as an app link and needs no package query. */
export const playStore: StorePort = {
  build: () => versionCode.safeParse(Application.nativeBuildVersion).data ?? null,
  open: async () => {
    await Linking.openURL(`${PLAY_PAGE}${Application.applicationId ?? ''}`);
  },
};
