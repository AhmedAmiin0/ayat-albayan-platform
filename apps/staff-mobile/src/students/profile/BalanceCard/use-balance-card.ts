import { type, useTheme } from '@ab/mobile-kit';
import { packageLine, useRenewalThreshold, useStudentBalance } from '@/payments';

export function useBalanceCard(studentId: string) {
  const { color } = useTheme();
  const balance = useStudentBalance(studentId).data;
  const line = packageLine(balance, useRenewalThreshold());
  return {
    balance,
    line,
    current: balance?.current ?? null,
    small: {
      fontFamily: type.ui[500],
      fontSize: type.size.xs,
      lineHeight: type.lineHeight(type.size.xs),
      color: color.ink2,
      fontVariant: ['tabular-nums' as const],
    },
  };
}
