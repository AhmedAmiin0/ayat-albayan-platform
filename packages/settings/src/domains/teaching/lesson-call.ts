import type { SettingDef } from '../../defs';

/** Ring to join (docs/79 §1, §5): off until both apps carry the call screen. */
export const LESSON_CALL_SETTINGS = {
  lesson_call_enabled: {
    module: 'scheduling', group: 'attend', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false,
    labelKey: 'settings.lessonCallEnabled', hintKey: 'settings.hints.lessonCallEnabled',
  },
  lesson_call_daily_max: {
    module: 'scheduling', group: 'attend', reachesFamilies: true,
    type: 'int', default: 2, min: 1, max: 5,
    labelKey: 'settings.lessonCallDailyMax', hintKey: 'settings.hints.lessonCallDailyMax',
  },
  lesson_call_ring_seconds: {
    module: 'scheduling', group: 'attend', reachesFamilies: true,
    type: 'int', default: 30, min: 15, max: 60,
    labelKey: 'settings.lessonCallRingSeconds', hintKey: 'settings.hints.lessonCallRingSeconds',
  },
} as const satisfies Record<string, SettingDef>;
