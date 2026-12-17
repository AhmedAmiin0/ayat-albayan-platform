import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['teacher_chat_number_id'] as const satisfies readonly SettingKey[];
type TeacherChatSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The number a teacher's chat sends leave from (docs/71 Part 2); cached like every setting. */
@Injectable()
export class TeacherChatNumberSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<TeacherChatSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
