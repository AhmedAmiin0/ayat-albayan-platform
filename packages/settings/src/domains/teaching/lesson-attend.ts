import type { SettingDef } from '../../defs';

/**
 * The attendance ask and short rings before a lesson (docs/76 §6). The ranges keep every first
 * ring above every second one, so no pair of saved values can swap or merge the two rings.
 */
export const LESSON_ATTEND_SETTINGS = {
  lesson_attend_ring_enabled: {
    module: 'scheduling', group: 'attend', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false,
    labelKey: 'settings.lessonAttendRingEnabled', hintKey: 'settings.hints.lessonAttendRingEnabled',
  },
  lesson_ring_first_min: {
    module: 'scheduling', group: 'attend', reachesFamilies: true,
    type: 'int', default: 10, min: 6, max: 30,
    labelKey: 'settings.lessonRingFirstMin', hintKey: 'settings.hints.lessonRingFirstMin',
  },
  lesson_ring_second_min: {
    module: 'scheduling', group: 'attend', reachesFamilies: true,
    type: 'int', default: 5, min: 1, max: 5,
    labelKey: 'settings.lessonRingSecondMin', hintKey: 'settings.hints.lessonRingSecondMin',
  },
} as const satisfies Record<string, SettingDef>;
