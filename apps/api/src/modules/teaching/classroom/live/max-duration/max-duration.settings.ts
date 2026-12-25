import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = [
  'meeting_max_minutes',
  'join_opens_before_min',
  'join_closes_after_min',
] as const satisfies readonly SettingKey[];
type MaxDurationSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** meeting_max_minutes 0 disables MeetingMaxDurationJob; the window caps a kept lesson room. */
@Injectable()
export class MaxDurationSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<MaxDurationSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
