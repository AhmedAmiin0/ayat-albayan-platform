import { seedUser } from '../../core/db';
import { USERS } from '../../core/users';
import { freshDigits, seedLead, setSetting } from '../../core/messages';
import { withSql } from '../../core/schedule';
import { seedPortalFamily } from '../../people/family-portal';
import { codeSentTo, codesSent, openCodes, post } from '../../people/family-sign-in';
import { runningLessonOf, setMeetLink } from '../../teaching/mushaf-room';
import type { DeviceFamily, SeededChat } from '../device.types';

// The device run's data, in the throwaway CI database: invented names, fake numbers, the e2e
// seed's own logins (support/core/users.ts) and one assistant (base role sales).

export const HELPER = {
  email: 'helper@e2e.local',
  password: 'Helper-e2e-123',
  role: 'sales',
  fullName: 'مساعد الاختبار',
} as const;

const HOUR_MS = 3_600_000;
const ROOM_SWITCHES = [
  'classroom_mushaf_enabled',
  'classroom_books_enabled',
  'classroom_video_enabled',
  'classroom_phone_board_enabled',
  'classroom_phone_share_enabled',
  'family_meetings_in_app',
] as const;

/** A lead's chat on the chat line whose last inbound came `hoursAgo` hours ago. */
async function seedChat(label: string, hoursAgo: number): Promise<SeededChat> {
  const digits = freshDigits();
  const phone = `+${digits}`;
  const name = `${label} ${digits.slice(-4)}`;
  await seedLead({ phone, name, lastInboundHoursAgo: hoursAgo });
  const at = new Date(Date.now() - hoursAgo * HOUR_MS);
  await withSql(
    (sql) => sql`
    insert into public.messages (direction, phone_e164, body, line, created_at)
    values ('inbound', ${phone}, 'السلام عليكم، أريد حجز حلقة تجريبية', 'chat', ${at})`,
  );
  return { phone, name };
}

/** Every phone room tool on, and the family app's rooms in the app rather than the browser. */
async function roomSwitches(): Promise<void> {
  for (const key of ROOM_SWITCHES) await setSetting(key, true);
}

/** Room tools and team inbox on, the assistant's login, two chats: inside 24 h and past it. */
export async function seedStaffScene(): Promise<{ open: SeededChat; closed: SeededChat }> {
  await setSetting('crm_inbox_enabled', true);
  await roomSwitches();
  await seedUser(HELPER);
  const open = await seedChat('محادثة مفتوحة', 1);
  const closed = await seedChat('محادثة منتهية', 30);
  return { open, closed };
}

/** An internal meeting the teacher created, open now (its room is the staff app's). */
export async function seedMeeting(): Promise<string> {
  return withSql(async (sql) => {
    const [m] = await sql<{ id: string }[]>`insert into public.meetings (title, created_by)
      select 'اجتماع المعلمين', u.id from auth.users u where u.email = ${USERS.teacher.email}
      returning id`;
    if (!m) throw new Error('meeting not written');
    return m.id;
  });
}

/** The child's first password, as the family app's «forgot» path sets it (code to the guardian). */
async function childPassword(code: string, phone: string): Promise<string> {
  const password = `Child-e2e-${String(Date.now() % 100_000)}`;
  const before = await codesSent(phone);
  const asked = await post('/auth/password/forgot', { identifier: code });
  if (asked.status !== 202) throw new Error(`forgot: ${asked.status}`);
  const sent = await codeSentTo(phone, before);
  const reset = await post('/auth/password/reset', { identifier: code, code: sent, password });
  if (reset.status !== 204) throw new Error(`reset: ${reset.status}`);
  return password;
}

/**
 * Abrar's family with a lesson running now in our classroom (no Meet link). `test` makes the
 * student a test account (docs/56), which may capture: only the store videos use one.
 */
export async function seedDeviceFamily(test: boolean): Promise<DeviceFamily> {
  await openCodes();
  await roomSwitches();
  const family = await seedPortalFamily();
  const lessonId = await runningLessonOf(family.first.id);
  await setMeetLink(lessonId, null);
  await withSql(
    (sql) => sql`select public.set_test_flag('student', ${family.first.id}, ${test}, null)`,
  );
  const password = await childPassword(family.first.code, family.phone);
  return { ...family, lessonId, password };
}
