import { counted } from '@ab/core';
import { toggleDay } from '@ab/schedule';
import { WEEK_ORDER } from '@ab/shared';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { weekdayName } from '../week-rows';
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
    onChange(result.days.map((day) => day.weekday).slice().sort((a, b) => a - b));
  };
  const days: DayToggle[] = WEEK_ORDER.map((weekday) => ({
    item: { value: String(weekday), label: weekdayName(weekday), disabled: weekday === locked },
    selected: weekday === locked || value.includes(weekday),
  }));
  return {
    days,
    toggle: (day: string) => toggle(Number(day)),
    refusal,
    lockedNote: locked === undefined ? null : t.booking.dayLocked,
  };
}
