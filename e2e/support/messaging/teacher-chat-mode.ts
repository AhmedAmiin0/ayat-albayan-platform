import { test } from '../core/fixtures';
import { setSetting } from '../core/messages';

/**
 * The teacher's WhatsApp chats (/teacher/inbox) open only in the whatsapp chat mode; the default is
 * the app chat. One worker runs the journeys, so the spec switches it and puts the default back.
 */
export function inWhatsappTeacherChatMode(): void {
  test.beforeAll(async () => setSetting('teacher_student_chat_mode', 'whatsapp'));
  test.afterAll(async () => setSetting('teacher_student_chat_mode', 'app'));
}
