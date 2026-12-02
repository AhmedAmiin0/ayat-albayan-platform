import type { AppSide } from '@ab/catalog';
import { useCodesOpen } from '@ab/web-kit/auth/login/use-codes-open';

export function useCodesGate(side: AppSide) {
  const open = useCodesOpen(side);
  return { open };
}
