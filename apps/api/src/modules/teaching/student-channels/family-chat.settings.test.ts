import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { FamilyChatSettings, TeacherChatSettings } from './family-chat.settings';

// Who chats, read from the cached settings (docs/50 §2, docs/71 Part 2).
describe('the chat settings', () => {
  it('family_chat_enabled: off by default, on when set', async () => {
    expect(await readerOf(FamilyChatSettings).enabled()).toBe(false);
    expect(await readerOf(FamilyChatSettings, { family_chat_enabled: true }).enabled()).toBe(true);
  });

  it('the teacher hears the chat while her page shows it: in app mode, the default', async () => {
    expect(await readerOf(TeacherChatSettings).enabled()).toBe(true);
    const whatsapp = readerOf(TeacherChatSettings, { teacher_student_chat_mode: 'whatsapp' });
    expect(await whatsapp.enabled()).toBe(false);
  });

  it('the switch old phone bundles read decides nothing here', async () => {
    const off = readerOf(TeacherChatSettings, { teacher_student_messages_enabled: false });
    expect(await off.enabled()).toBe(true);
    const left = readerOf(TeacherChatSettings, {
      teacher_student_messages_enabled: true,
      teacher_student_chat_mode: 'whatsapp',
    });
    expect(await left.enabled()).toBe(false);
  });
});
