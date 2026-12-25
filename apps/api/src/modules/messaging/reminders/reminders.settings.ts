import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/**
 * The lookahead, the automatic-messages switch, the academy's default meeting links (trials
 * apart), the lesson join window (joinWindowConfig), and whether a lesson needs a confirmation at
 * all (the lesson_needs_confirmation push). The reminder timing and switches are notification
 * rules (NotificationPolicy).
 */
const KEYS = [
  'reminder_lookahead_hours',
  'auto_messages_enabled',
  'meeting_link_auto',
  'trial_lessons_platform',
  'join_opens_before_min',
  'join_closes_after_min',
  'lesson_confirmation_required',
] as const satisfies readonly SettingKey[];
export type RemindersSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/** The reminder job's academy settings (docs/25 §4), read by RemindersJob. One cached store.all(), only these keys. */
@Injectable()
export class RemindersSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<RemindersSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
