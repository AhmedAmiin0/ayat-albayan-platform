import type { BadgePop } from '../badge-pop.types';
import { useBadgePop } from '../use-badge-pop';

export function useCheckBadge(still: boolean): BadgePop {
  return useBadgePop(still);
}
