import { shape, type, useTheme } from '@ab/mobile-kit';
import { borderTone } from '@/teacher/report/components/border-tone';
import type { ChoiceChipsProps } from './ChoiceChips.types';

export function useChoiceChips<V extends string>(p: ChoiceChipsProps<V>) {
  const { color } = useTheme();
  return {
    titleStyle: {
      fontFamily: type.ui[600],
      fontSize: type.size.sm,
      lineHeight: type.lineHeight(type.size.sm, true),
      color: p.invalid ? color.bad : color.ink,
    },
    chips: p.items.map((item) => ({ ...item, on: item.value === p.value })),
    chipStyle: (on: boolean) => ({
      minHeight: shape.control.touch,
      justifyContent: 'center' as const,
      paddingHorizontal: 12,
      borderRadius: shape.radius.md,
      borderWidth: 1,
      borderColor:
        color[
          borderTone([
            [on, 'lapis'],
            [p.invalid, 'bad'],
          ])
        ],
      backgroundColor: on ? color.lapisWash : color.raised,
      opacity: p.disabled && !on ? 0.6 : 1,
    }),
    chipTextStyle: (on: boolean) => ({
      fontFamily: type.ui[on ? 700 : 500],
      fontSize: type.size.sm,
      lineHeight: type.lineHeight(type.size.sm),
      color: on ? color.ink : color.ink2,
    }),
  };
}
