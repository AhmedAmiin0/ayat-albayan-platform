import { t, shape, type, useTheme } from '@ab/mobile-kit';
import { WEEK_ORDER } from '@/inbox/qualification/lib/qualification-form';
import type { DayChipsProps } from './DayChips.types';
import { toggleDay } from './toggle-day';

const weekday: Record<string, string> = t.enums.weekday;

export function useDayChips({ value, onChange, locked }: DayChipsProps) {
  const { color } = useTheme();
  return {
    days: WEEK_ORDER.map((day) => ({
      day,
      label: weekday[String(day)],
      fixed: day === locked,
      on: day === locked || value.includes(day),
    })),
    toggle: (day: number) => onChange(toggleDay(value, day)),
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
