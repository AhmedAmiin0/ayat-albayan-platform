import { type, useTheme } from '@ab/mobile-kit';

export function usePaymentTotals() {
  const { color } = useTheme();
  const small = {
    fontFamily: type.ui[500],
    fontSize: type.size.xs,
    color: color.ink2,
    fontVariant: ['tabular-nums' as const],
  };
  return { small };
}
