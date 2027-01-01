import type { SettingKey } from '@ab/settings';
import { Injectable } from '@nestjs/common';
import { readSlice, type SettingsSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

/**
 * The lesson join window (joinWindowConfig), the title of a meeting created without one, and the
 * academy meeting modes of a teacher with none, trials apart (RoomAdmission: held on Meet or not),
 * how long before the end the end for everyone opens; which LiveKit server a new room uses;
 * whether a student's meeting invitation opens the family app.
 */
const KEYS = [
  'join_opens_before_min',
  'join_closes_after_min',
  'default_meeting_title',
  'meeting_link_auto',
  'trial_lessons_platform',
  'end_for_all_before_min',
  'classroom_server',
  'classroom_cloud_hours',
  'family_meeting_links_in_app',
] as const satisfies readonly SettingKey[];
export type ClassroomSettingsValues = SettingsSlice<(typeof KEYS)[number]>;

/**
 * The classroom's academy settings (docs/25 §4): ClassroomQueries, StudentLinkQueries,
 * InternalMeetingsQueries and RoomJoinService read them here. One cached store.all(), only these keys.
 */
@Injectable()
export class ClassroomSettings {
  constructor(private readonly store: SettingsService) {}

  read(): Promise<ClassroomSettingsValues> {
    return readSlice(this.store, KEYS);
  }
}
