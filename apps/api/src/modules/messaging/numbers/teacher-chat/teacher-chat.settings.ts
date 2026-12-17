import type { AcademySettings, SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = [
  'teacher_student_chat_mode',
  'teacher_chat_number_id',
] as const satisfies readonly SettingKey[];
type TeacherChatValues = SettingsSlice<(typeof KEYS)[number]>;

/**
 * The one writer of teacher_student_chat_mode, teacher_chat_number_id and the two chat switches
 * (PATCH /settings never writes them): one config_set, then the cache is dropped.
 */
@Injectable()
export class TeacherChatModeStore {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<TeacherChatValues> {
    return readSlice(this.store, KEYS);
  }

  write(values: Partial<AcademySettings>, actorId: string): Promise<void> {
    return this.store.write(values, actorId);
  }
}
