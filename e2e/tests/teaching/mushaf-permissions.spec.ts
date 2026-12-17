import { expect, test } from '../../support/core/fixtures';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import { markWords, mushaf, setMushafEnabled } from '../../support/teaching/mushaf';
import { replayPacket, sentPackets, wordsOf } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73: the student may point only while the teacher allows it. The receiver decides from the
// sender's LiveKit identity, so even a point message forged on the student's own data channel
// (the teacher's captured packet, re-sent by the student) must change nothing on the teacher.

const SETTLE_MS = 1_500;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('student pointing permission', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('refused while the permission is off, applied once it is on', async ({ browser }) => {
    test.setTimeout(150_000);
    const { lessonId } = await seedLiveLesson('طالبة الإشارة');
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سهيلة' });
    await expectConnected(teacher, 2);
    await shareMushaf(teacher, [student]);
    const T = mushaf(teacher);
    const S = mushaf(student);
    const [first = '', second = '', third = ''] = await wordsOf(teacher, 3);

    await expect(T.permStudent).not.toBeChecked();
    await expect(S.tool('point')).toHaveCount(0);
    await expect(S.tool('shade')).toHaveCount(0);
    await expect(S.tool('mistake')).toHaveCount(0);

    // The teacher points at the first word; that packet is the one the student forges.
    await markWords(teacher, { tool: 'point', keys: [first] });
    await expect(S.word(first)).toHaveAttribute('data-pointed', 'teacher');
    const point = (await sentPackets(teacher)).findLast((p) => p.json.includes('"t":"point"'));
    expect(point, 'the teacher sent a point packet').toBeDefined();
    await markWords(teacher, { tool: 'point', keys: [second] });
    await expect(S.word(second)).toHaveAttribute('data-pointed', 'teacher');

    const forged = await replayPacket(student, point?.raw ?? '');
    test.info().annotations.push({ type: 'forged point sent', description: String(forged) });
    await teacher.waitForTimeout(SETTLE_MS);
    await expect(T.pointed('other')).toHaveCount(0);
    await expect(T.word(first)).not.toHaveAttribute('data-pointed', 'other');

    await T.permStudent.click();
    await expect(T.permStudent).toBeChecked();
    await expect(S.tool('point')).toBeVisible();
    await expect(S.tool('mistake')).toHaveCount(0);
    await markWords(student, { tool: 'point', keys: [third] });
    await expect(S.word(third)).toHaveAttribute('data-pointed', 'me');
    await expect(T.word(third)).toHaveAttribute('data-pointed', 'other');
    await shot(teacher, 'mushaf-teacher-sees-student-pointer');

    // Off again: the student's tools go away.
    await T.permStudent.click();
    await expect(S.tool('point')).toHaveCount(0);
    await closeAll([teacher, student]);
  });
});
