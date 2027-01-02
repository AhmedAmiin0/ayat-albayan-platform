import { joinWindowConfig } from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

/** The join window, the default title, the meeting modes, when the end opens, which server. */
const BEFORE = [
  'join_opens_before_min',
  'join_closes_after_min',
  'default_meeting_title',
  'meeting_link_auto',
  'trial_lessons_platform',
  'end_for_all_before_min',
  'classroom_server',
  'classroom_cloud_hours',
  'family_meeting_links_in_app',
] as const;

describe('ClassroomSettings', () => {
  it('reads exactly its keys, in order, with the registry defaults', async () => {
    const values = await readerOf(ClassroomSettings).read();
    expect(Object.keys(values)).toEqual(BEFORE);
    expect(values).toEqual(Object.fromEntries(BEFORE.map((k) => [k, SETTING_DEFAULTS[k]])));
  });

  it('answers the stored values: the join window and the default meeting title', async () => {
    const values = await readerOf(ClassroomSettings, { join_opens_before_min: 5, default_meeting_title: 'لقاء' }).read();
    expect(joinWindowConfig(values)).toEqual(joinWindowConfig({ ...SETTING_DEFAULTS, join_opens_before_min: 5 }));
    expect(values.default_meeting_title).toBe('لقاء');
  });
});
