import { CRM_SETTING_KEYS } from '../domains/crm';
import { HR_SWITCH_KEYS } from '../domains/hr';
import { describe, expect, it } from 'vitest';
import { PUBLIC_SETTING_DEFAULTS, PUBLIC_SETTING_KEYS, publicSettings } from '../public';
import { TEACHER_PAGE_KEYS } from '../domains/teaching/teacher-pages';
import { SETTING_DEFAULTS, SETTINGS_REGISTRY } from '../registry';
import { isValidSetting, readSettings } from './validate';

describe('readSettings', () => {
  it('fills defaults for missing rows; valid stored values win', () => {
    const s = readSettings([
      { key: 'join_opens_before_min', value: 30 },
      { key: 'academy_whatsapp_e164', value: '+201001234567' },
    ]);
    expect(s).toEqual({ ...SETTING_DEFAULTS, join_opens_before_min: 30, academy_whatsapp_e164: '+201001234567' });
  });

  it.each([
    ['join_opens_before_min', 181],
    ['join_closes_after_min', '120'],
    ['upload_max_mb', 50],
    ['academy_whatsapp_e164', '0536900446'],
    ['academy_timezone', 'Nowhere/City'],
    ['default_meeting_title', ''],
    ['late_cancel_hours', -1],
    ['follow_up_hours', [72, 24]],
    ['feedback_mode', 'both'],
    ['reporting_currency', 'sar'],
    ['meeting_link_auto', 'true'],
  ])('malformed %s = %j reads as the default', (key, value) => {
    expect(readSettings([{ key, value }])).toEqual(SETTING_DEFAULTS);
  });

  it('a JSON null is valid only for nullable entries', () => {
    expect(isValidSetting(SETTINGS_REGISTRY.late_cancel_hours, null)).toBe(true);
    expect(isValidSetting(SETTINGS_REGISTRY.recording_consent_notice, null)).toBe(true);
    expect(isValidSetting(SETTINGS_REGISTRY.booking_horizon_weeks, null)).toBe(false);
    expect(isValidSetting(SETTINGS_REGISTRY.academy_contact, null)).toBe(false);
  });
});

describe('public settings', () => {
  it('only the public keys go out, with their defaults before the API answers', () => {
    expect([...PUBLIC_SETTING_KEYS].sort()).toEqual(
      [
        'academy_contact', 'academy_whatsapp_e164', 'join_closes_after_min', 'join_opens_before_min', 'lesson_confirmation_required',
        'makeup_window_days', 'meeting_link_auto', 'meetings_in_app', 'recording_consent_notice', 'upload_max_mb',
        ...TEACHER_PAGE_KEYS,
        'family_chat_enabled', 'family_meetings_in_app', 'maintenance_mode', 'teacher_student_chat_mode',
        'classroom_mushaf_enabled', 'app_min_build_staff', 'app_min_build_family',
        'classroom_books_enabled', 'books_max_mb',
        ...CRM_SETTING_KEYS,
        ...HR_SWITCH_KEYS,
        'classroom_video_enabled', 'classroom_phone_share_enabled',
        'classroom_phone_board_enabled',
      ].sort(),
    );
    expect(publicSettings({ ...SETTING_DEFAULTS, messaging_enabled: true })).toEqual(
      PUBLIC_SETTING_DEFAULTS,
    );
    expect(PUBLIC_SETTING_DEFAULTS).not.toHaveProperty('messaging_enabled');
  });
});
