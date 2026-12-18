import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/** GET /students/:id: the academy default meeting mode of a teacher whose own mode is null. */
const KEYS = ['meeting_link_auto'] as const satisfies readonly SettingKey[];
type StudentsSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The academy settings the students module reads (common/settings/settings-slice.ts). */
@Injectable()
export class StudentsSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<StudentsSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
