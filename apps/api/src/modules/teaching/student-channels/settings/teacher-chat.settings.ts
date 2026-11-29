import type { SettingKey } from '@ab/settings';
import { Inject, Injectable } from '@nestjs/common';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const TEACHER_KEYS = ['teacher_student_messages_enabled'] as const satisfies readonly SettingKey[];

/** Default off: while off the teacher has no chat page, so chat sends teachers no push or bell. */
@Injectable()
export class TeacherChatSettings {
  constructor(@Inject(SettingsService) private readonly store: SettingsService) {}

  async enabled(): Promise<boolean> {
    return (await readSlice(this.store, TEACHER_KEYS)).teacher_student_messages_enabled;
  }
}
