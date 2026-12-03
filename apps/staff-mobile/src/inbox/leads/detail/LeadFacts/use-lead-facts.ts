import { shape, type, useTheme } from '@ab/mobile-kit';

export function useLeadFacts() {
  const { color } = useTheme();
  return {
    valueStyle: {
      fontFamily: type.ui[500],
      fontSize: type.size.body,
      color: color.ink,
      fontVariant: ['tabular-nums' as const],
    },
    box: {
      borderWidth: 1,
      borderColor: color.rule,
      borderRadius: shape.radius.md,
      backgroundColor: color.raised,
    },
    rowStyle: (i: number) => ({
      minHeight: 44,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      gap: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderTopWidth: i === 0 ? 0 : 1,
      borderTopColor: color.rule,
    }),
    labelStyle: { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 },
  };
}
