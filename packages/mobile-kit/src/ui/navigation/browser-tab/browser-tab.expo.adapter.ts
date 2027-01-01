import { linkRowOf } from '@ab/shared';
import { getCustomTabsSupportingBrowsersAsync, openBrowserAsync } from 'expo-web-browser';
import { Platform } from 'react-native';
import type { BrowserTabPort } from './browser-tab.port';

/** Only Android hands an address to the app that claims it (iOS has no claimed links). */
const needsBrowser = (url: string): boolean =>
  Platform.OS === 'android' && linkRowOf(url)?.claimed === true;

async function browserPackage(): Promise<string> {
  const found = await getCustomTabsSupportingBrowsersAsync();
  const [any] = found.browserPackages;
  const name = found.preferredBrowserPackage ?? found.defaultBrowserPackage ?? any;
  if (!name) throw new Error('no_browser');
  return name;
}

/**
 * An address an app claims is opened in a browser named by its package: without one, Android may
 * hand it straight back to the app that is opening it.
 */
export const expoBrowserTab: BrowserTabPort = {
  open: async (url) => {
    const options = needsBrowser(url) ? [{ browserPackage: await browserPackage() }] : [];
    await openBrowserAsync(url, ...options);
  },
};
