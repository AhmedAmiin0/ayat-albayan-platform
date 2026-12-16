import { router } from 'expo-router';

/** A screen opened cold from a link has nothing beneath it: back then goes home, not nowhere. */
export function goBackOrHome(): void {
  const leave = router.canGoBack() ? () => router.back() : () => router.replace('/');
  leave();
}
