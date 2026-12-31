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

/** A link that opened elsewhere leaves the reader where they were, else on home. */
export function leaveLink(): void {
  const leave = router.canGoBack() ? () => router.back() : () => router.replace('/');
  leave();
}

/**
 * A screen the reader may already have open, as a meeting's link tapped twice: the link leaves
 * first, so that one screen is returned to instead of a copy of it above.
 */
export function openLinkedOnce(href: string): void {
  leaveLink();
  router.navigate(href);
}
