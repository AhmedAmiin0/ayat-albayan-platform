import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { withSql } from '../../support/core/schedule';
import { flows, saveLogs, seedDeviceFamily, teacherInRoom } from '../../support/device';
import { expectConnected, MEDIA_FLAGS } from '../../support/teaching/classroom-live';

// From the chat over a running lesson, the banner's way in returns to the room that is already
// open: a second room screen would join the student twice.

const ROUNDS = 3;

/** The child subscribed with its lesson's teacher: the chat is open to it. */
const openChat = (studentId: string, lessonId: string) =>
  withSql(
    (sql) => sql`update public.students set status = 'active',
    teacher_id = (select teacher_id from public.lessons where id = ${lessonId})
    where id = ${studentId}`,
  );

/** The stamp of LiveKit's webhook, which does not reach the local API: everyone joined is inside. */
const everyoneInside = (lessonId: string) =>
  withSql(
    (sql) => sql`update public.classroom_participants
    set entered_at = now(), presence_at = now(), left_at = null where lesson_id = ${lessonId}`,
  );

const joins = (lessonId: string) =>
  withSql(
    (sql) => sql<{ role: string; identity: string }[]>`
    select role::text as role, identity from public.classroom_participants
    where lesson_id = ${lessonId} order by role, identity`,
  );

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the chat over a running lesson', () => {
  test.skip(process.env.DEVICE_APP !== 'family', 'android-device.yml only (DEVICE_APP=family)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('goes back to the same room, joined once', async ({ browser }) => {
    test.setTimeout(30 * 60_000);
    await setSetting('family_chat_enabled', true);
    const family = await seedDeviceFamily(true);
    await openChat(family.first.id, family.lessonId);
    const failed = flows([
      ['family/sign-in', { CODE: family.first.code, PASSWORD: family.password }],
      ['family/room-join', {}],
    ]);
    const teacher = await teacherInRoom(browser, family.lessonId);
    await everyoneInside(family.lessonId);
    const before = await joins(family.lessonId);
    for (let round = 1; round <= ROUNDS && failed.length === 0; round += 1) {
      failed.push(...flows([['family/back-to-room', {}]]));
      console.log(`BACK round ${round} failed ${failed.join(',')}`);
    }
    saveLogs('back-to-room');
    const after = await joins(family.lessonId);
    console.log(`BACK joins ${JSON.stringify({ before, after })}`);
    expect(failed).toEqual([]);
    expect(after).toEqual(before);
    await expectConnected(teacher, 2);
    await teacher.context().close();
  });
});
