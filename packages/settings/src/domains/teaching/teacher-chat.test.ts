import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS } from '../../ownership';
import { PUBLIC_SETTING_DEFAULTS } from '../../public';
import { SETTINGS_REGISTRY } from '../../registry';
import { isEditableValueKey } from '../../value-groups/value-groups';
import { teacherChatModeSchema, teacherChatSwitches } from './teacher-chat';
import { teacherPageOn } from './teacher-pages';

const defaults = { ...PUBLIC_SETTING_DEFAULTS };

describe('teacher chat mode (docs/71 Part 2)', () => {
  it('app by default, public, written only by its own endpoint', () => {
    expect(SETTINGS_REGISTRY.teacher_student_chat_mode).toMatchObject({ default: 'app', public: true });
    expect(PUBLIC_SETTING_DEFAULTS.teacher_student_chat_mode).toBe('app');
    expect(OWNED_SETTING_KEYS.teacher_student_chat_mode).toBe('teacher_chat');
    expect(isEditableValueKey('teacher_student_chat_mode')).toBe(false);
    expect(isEditableValueKey('teacher_chat_number_id')).toBe(false);
  });

  it('keeps the number id off the public settings', () => {
    expect(Object.keys(PUBLIC_SETTING_DEFAULTS)).not.toContain('teacher_chat_number_id');
  });

  it('accepts only app and whatsapp', () => {
    expect(teacherChatModeSchema.safeParse('whatsapp').success).toBe(true);
    expect(teacherChatModeSchema.safeParse('sms').success).toBe(false);
  });

  it('turns the old switches to match the mode', () => {
    expect(teacherChatSwitches('whatsapp')).toEqual({
      teacher_chats_enabled: true,
      teacher_student_messages_enabled: false,
    });
    expect(teacherChatSwitches('app')).toEqual({
      teacher_chats_enabled: false,
      teacher_student_messages_enabled: true,
    });
  });

  it('shows one chat tab from the mode, whatever the old switches say', () => {
    const app = { ...defaults, teacher_chats_enabled: true };
    expect(teacherPageOn(app, 'chats')).toBe(false);
    expect(teacherPageOn(app, 'messages')).toBe(true);
    const wa = { ...defaults, teacher_student_chat_mode: 'whatsapp' as const };
    expect(teacherPageOn(wa, 'chats')).toBe(true);
    expect(teacherPageOn(wa, 'messages')).toBe(false);
  });
});
