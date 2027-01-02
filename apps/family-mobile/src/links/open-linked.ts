import { backToRunningRoom } from '@ab/mobile-kit/room';
import { router } from 'expo-router';

function openAboveHome(href: string): void {
  router.replace('/');
  router.push(href);
}

/**
 * A link's own screen. Opened warm, the link route sits above the screen the reader came from, so
 * the linked one takes its place; opened cold, nothing is beneath it, so home goes under it for
 * back to reach.
 */
export function openLinked(href: string): void {
  const open = router.canGoBack() ? () => router.replace(href) : () => openAboveHome(href);
  open();
}

/**
 * A link that opened elsewhere leaves the reader where they were, else on home. Signed out, the
 * stack has no home and ignores a way there, so it is the sign-in.
 */
export function leaveLink(signedIn: boolean): void {
  const first = signedIn ? '/' : '/login';
  const leave = router.canGoBack() ? () => router.back() : () => router.replace(first);
  leave();
}

/**
 * «Home» on a link's screen: the room running on this phone, which must never go on under another
 * screen, else the tabs.
 */
export function goHome(): void {
  if (!backToRunningRoom()) router.replace('/');
}

/**
 * A screen the reader may already have open, as a meeting's link tapped twice: the link leaves
 * first, so that one screen is returned to instead of a copy of it above. For a signed-in reader.
 */
export function openLinkedOnce(href: string): void {
  leaveLink(true);
  router.navigate(href);
}
