import { openBrowserAsync } from 'expo-web-browser';
import type { BrowserTabPort } from './browser-tab.port';

export const expoBrowserTab: BrowserTabPort = {
  open: async (url) => {
    await openBrowserAsync(url);
  },
};
