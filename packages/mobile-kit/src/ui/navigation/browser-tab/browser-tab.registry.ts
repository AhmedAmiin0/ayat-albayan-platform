import { expoBrowserTab } from './browser-tab.expo.adapter';
import type { BrowserTabPort } from './browser-tab.port';

/** Android (Custom Tabs) and iOS (SFSafariViewController) both open the tab through Expo. */
export const browserTabPort = (): BrowserTabPort => expoBrowserTab;
