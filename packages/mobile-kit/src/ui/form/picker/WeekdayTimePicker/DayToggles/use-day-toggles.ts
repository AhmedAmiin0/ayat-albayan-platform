import { counted } from '@ab/core';
import { toggleDay } from '@ab/schedule';
import { WEEK_ORDER } from '@ab/shared';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { weekdayName, weekdayShort } from '../week-rows';
import type { DayToggle, DayTogglesProps } from './DayToggles.types';

const WEEK_DAYS = 7;

export function useDayToggles({ value, onChange, most, locked }: DayTogglesProps) {
  const [refusal, setRefusal] = useState<string | null>(null);
  const cap = most ?? WEEK_DAYS;
  const toggle = (weekday: number) => {
    const picks = value.map((day) => ({ weekday: day, time: null }));
    const result = toggleDay(picks, weekday, cap);
    const line = result.refused === 'most' ? counted(t.courseDays.mostReached, cap) : null;
    setRefusal(line);
    if (line !== null) {
      AccessibilityInfo.announceForAccessibility(line);
      return;
    }
    onChange(result.days.map((day) => day.weekday).sort((a, b) => a - b));
  };
  const days: DayToggle[] = WEEK_ORDER.map((weekday) => ({
    item: {
      value: String(weekday),
      label: weekdayShort(weekday),
      spoken: weekdayName(weekday),
      disabled: weekday === locked,
    },
    selected: weekday === locked || value.includes(weekday),
  }));
  const picked = days.filter((day) => day.selected).length;
  const count =
    most === undefined || most === null
      ? null
      : t.courseDays.dayCount.replace('{n}', String(picked)).replace('{m}', String(most));
  return {
    days,
    toggle: (day: string) => toggle(Number(day)),
    refusal,
    count,
    lockedNote: locked === undefined ? null : t.booking.dayLocked,
  };
}
