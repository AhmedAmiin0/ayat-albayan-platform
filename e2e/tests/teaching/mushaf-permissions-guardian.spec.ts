import { expect, test } from '../../support/core/fixtures';
import { stubReset } from '../../support/core/wa-stub';
import { familyClassroomOff, familyClassroomOn } from '../../support/teaching/family-classroom';
import { SINGLE_LINE } from '../../support/messaging/wa-lines';
import { seedPortalFamily } from '../../support/people/family-portal';
import { closeCodes, openCodes } from '../../support/people/family-sign-in';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import { markWords, mushaf, setMushafEnabled } from '../../support/teaching/mushaf';
import { replayPacket, sentPackets, wordAt } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  openGuardian,
  openTeacher,
  runningLessonOf,
  setMeetLink,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73: the guardian only watches. Its join token cannot publish data, it gets no tools, and a
// mark message re-sent from its page (the teacher's captured packet) is applied nowhere.

const SETTLE_MS = 1_500;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('the guardian watches only', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.skip(SINGLE_LINE, 'E2E_LINES=single: no chat line, so no sign-in codes');
  test.beforeEach(async () => {
    test.skip(
      test.info().project.name !== 'desktop',
      'one browser: sign-in codes are rate limited',
    );
    await stubReset();
    await openCodes();
    await setMushafEnabled(true);
  });
  test.afterEach(async () => {
    await closeCodes();
    await setMushafEnabled(false);
    await familyClassroomOff();
  });

  test('no tools, a data-less token, and nothing it sends is applied', async ({ browser }) => {
    test.setTimeout(150_000);
    const family = await seedPortalFamily();
    const lessonId = await runningLessonOf(family.first.id);
    await setMeetLink(lessonId, null);
    await familyClassroomOn(lessonId);
    const teacher = await openTeacher(browser, lessonId);
    const { page: guardian, grant } = await openGuardian(browser, family);
    expect(grant).toEqual({ role: 'guardian', canPublishData: false });
    await expectConnected(teacher, 2);
    await expectConnected(guardian, 2);
    await shareMushaf(teacher, [guardian]);
    const G = mushaf(guardian);
    const T = mushaf(teacher);
    await expect(G.anyTool).toHaveCount(0);
    await expect(G.permStudent).toHaveCount(0);
    await expect(G.saveMarks).toHaveCount(0);

    const key = await wordAt(teacher, 1);
    await markWords(teacher, { tool: 'mistake', keys: [key] });
    await expect(G.word(key)).toHaveAttribute('data-mark', 'mistake');
    await expect(G.watchStatus).toContainText(await T.word(key).innerText());
    await shot(guardian, 'mushaf-guardian-status');
    const mark = (await sentPackets(teacher)).findLast((p) => p.json.includes('"t":"mark"'));
    expect(mark, 'the teacher sent a mark packet').toBeDefined();
    await markWords(teacher, { tool: 'erase', keys: [key] });
    await expect(G.word(key)).not.toHaveAttribute('data-mark');

    const forged = await replayPacket(guardian, mark?.raw ?? '');
    test.info().annotations.push({ type: 'forged mark sent', description: String(forged) });
    await guardian.waitForTimeout(SETTLE_MS);
    await expect(T.word(key)).not.toHaveAttribute('data-mark');
    await expect(G.word(key)).not.toHaveAttribute('data-mark');
    await expect(T.marked).toHaveCount(0);
    await closeAll([teacher, guardian]);
  });
});
