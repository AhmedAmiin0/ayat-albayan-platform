import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = [
  'lesson_call_enabled',
  'lesson_call_daily_max',
  'lesson_call_ring_seconds',
  'join_opens_before_min',
  'join_closes_after_min',
  'academy_timezone',
  'meeting_link_auto',
  'trial_lessons_platform',
] as const satisfies readonly SettingKey[];
export type LessonCallSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/**
 * Ring to join (docs/79 §5): the switch, the day's cap and the ring time; the classroom's join
 * window, so a ring never starts before Answer could open the room; the academy's zone, whose
 * calendar day the cap counts; and the default ways in of a teacher without a mode, trials apart.
 */
@Injectable()
export class LessonCallSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<LessonCallSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
