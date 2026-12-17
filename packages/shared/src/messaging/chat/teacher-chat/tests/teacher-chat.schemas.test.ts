import { describe, expect, it } from 'vitest';
import { teacherChatRoutes } from '../teacher-chat.routes';
import { teacherChatSettingsSchema } from '../teacher-chat.schemas';

const NUMBER = '0b5c7c8e-2f1a-4d3b-9c6e-1a2b3c4d5e6f';

describe('teacher chat settings', () => {
  it('takes a mode and a number id or null', () => {
    expect(teacherChatSettingsSchema.parse({ mode: 'whatsapp', number_id: NUMBER })).toEqual({
      mode: 'whatsapp',
      number_id: NUMBER,
    });
    expect(teacherChatSettingsSchema.safeParse({ mode: 'app', number_id: null }).success).toBe(true);
  });

  it('refuses another mode or a number that is not an id', () => {
    expect(teacherChatSettingsSchema.safeParse({ mode: 'sms', number_id: null }).success).toBe(false);
    expect(teacherChatSettingsSchema.safeParse({ mode: 'app', number_id: '12' }).success).toBe(false);
  });

  it('reads with settings.read and writes with settings.write', () => {
    expect(teacherChatRoutes.view.permissions).toEqual(['settings.read']);
    expect(teacherChatRoutes.save).toMatchObject({ method: 'PUT', permissions: ['settings.write'] });
  });
});
