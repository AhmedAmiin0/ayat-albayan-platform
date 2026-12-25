import { usePresenceSelf } from '@ab/web-kit';

/** Every signed-in family is online for its teacher while a page is open (docs/33 §1.1). */
export function useFamilyShell(): void {
  usePresenceSelf();
}
