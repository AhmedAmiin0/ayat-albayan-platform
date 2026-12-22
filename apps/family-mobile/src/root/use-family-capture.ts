import { usePreventCapture } from '@ab/mobile-kit';

/** Private recording build only: never merged. Screenshots and screen recording stay allowed. */
export function useFamilyCapture(_signedIn: boolean): void {
  usePreventCapture(false);
}
