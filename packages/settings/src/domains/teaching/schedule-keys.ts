import type { SettingKey } from '../../registry';

/** The schedule keys, in order, for both layout.ts and value-groups.ts. */
export const SCHEDULE_KEYS = [
  'booking_horizon_weeks',
  'late_cancel_hours',
  'makeup_window_days',
  'teachers_always_available',
  'lesson_confirmation_required',
  'lesson_outcome_grace_minutes',
] as const satisfies readonly SettingKey[];

/** The attendance ask and ring keys (docs/76 §6): their own values group, after the schedule. */
export const ATTEND_KEYS = [
  'lesson_attend_ring_enabled',
  'lesson_ring_first_min',
  'lesson_ring_second_min',
  'lesson_call_enabled',
  'lesson_call_daily_max',
  'lesson_call_ring_seconds',
] as const satisfies readonly SettingKey[];
