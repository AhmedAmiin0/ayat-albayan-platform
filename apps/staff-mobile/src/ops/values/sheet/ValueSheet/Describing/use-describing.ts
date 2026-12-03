import { useFocusOnMount } from '@/ops/values/hooks/use-focus-on-mount';

/** Screen-reader focus moves to the title so the mode change is announced. */
export function useDescribing() {
  return useFocusOnMount();
}
