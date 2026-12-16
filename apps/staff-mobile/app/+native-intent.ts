import { staffLinkRedirect } from '@/core/links';
import { shareRedirect } from '@/inbox';

/**
 * Every URL the system opens the app with, cold or warm (expo-router). An Android share arrives as
 * ayatalbayan://expo-sharing (expo-sharing and plugins/share-intent) and becomes /share; a staff
 * App Link becomes its app/link/ route (docs/72 Part 6); anything else, the Stripe return
 * included, is left as it came (docs/38 §mobile 1).
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return staffLinkRedirect(shareRedirect(path));
}
