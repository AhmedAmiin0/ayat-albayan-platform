import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';
import type { RingSwitches } from './lesson-ring.types';

const KEYS = [
  'lesson_ring_call_enabled',
  'meeting_link_auto',
] as const satisfies readonly SettingKey[];

/** The ring's switch, and the academy default that says whether a lesson is on the platform. */
@Injectable()
export class LessonRingSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<RingSwitches> {
    return readSlice(this.store, KEYS);
  }
}
