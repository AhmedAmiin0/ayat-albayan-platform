import { shape, type, useTheme } from '@ab/mobile-kit';
import type { DayChipsProps } from './DayChips.types';
import { toggleDay } from './toggle-day';

export function useDayChips({ value, onChange, locked }: DayChipsProps) {
  const { color } = useTheme();
  return {
    toggle: (day: number) => onChange(toggleDay(value, day)),
    isOn: (day: number) => day === locked || value.includes(day),
    chipStyle: (on: boolean) => ({
      minHeight: 36,
      justifyContent: 'center' as const,
      paddingHorizontal: 14,
      borderRadius: shape.radius.pill,
      borderWidth: 1,
      borderColor: on ? color.inverse : color.rule,
      backgroundColor: on ? color.inverse : color.raised,
    }),
    textStyle: (on: boolean) => ({
      fontFamily: type.ui[600],
      fontSize: type.size.sm,
      lineHeight: 22,
      color: on ? color.onInverse : color.ink,
    }),
    noteStyle: {
      fontFamily: type.ui[400],
      fontSize: type.size.xs,
      lineHeight: type.lineHeight(type.size.xs),
      color: color.ink2,
    },
  };
}
