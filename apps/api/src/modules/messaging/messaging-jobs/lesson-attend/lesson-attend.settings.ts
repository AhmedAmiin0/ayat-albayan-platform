import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = [
  'lesson_attend_ring_enabled',
  'lesson_ring_first_min',
  'lesson_ring_second_min',
] as const satisfies readonly SettingKey[];
export type LessonAttendSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The attendance ask and ring switch and its two ring times (docs/76 §6). */
@Injectable()
export class LessonAttendSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<LessonAttendSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
