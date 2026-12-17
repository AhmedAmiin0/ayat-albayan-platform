import { expect, test } from '../../support/core/fixtures';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import {
  expectStageReady,
  markWords,
  mushaf,
  setMushafEnabled,
  turn,
} from '../../support/teaching/mushaf';
import { wordsOf } from '../../support/teaching/mushaf-probe';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73: a student who joins after the teacher marked words asks for the state (sync-request)
// and gets the page, the marks and the permission from the teacher only.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('late joiner', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setMushafEnabled(true));
  test.afterEach(() => setMushafEnabled(false));

  test('a student who joins later sees the page and every mark', async ({ browser }) => {
    test.setTimeout(150_000);
    const { lessonId } = await seedLiveLesson('طالبة متأخرة');
    const teacher = await openTeacher(browser, lessonId);
    await shareMushaf(teacher, []);
    const T = mushaf(teacher);

    // Marks on two pages; the teacher stays on the second.
    const [a = '', b = ''] = await wordsOf(teacher, 2);
    await markWords(teacher, { tool: 'mistake', keys: [a] });
    await markWords(teacher, { tool: 'tajweed', keys: [b] });
    const pageNo = await turn(teacher, 'next');
    const [c = '', d = ''] = await wordsOf(teacher, 2);
    await markWords(teacher, { tool: 'note', keys: [c] });
    await markWords(teacher, { tool: 'mistake', keys: [d] });
    await T.permStudent.click();
    await expect(T.permStudent).toBeChecked();

    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'رقية' });
    await expectConnected(teacher, 2);
    const S = mushaf(student);
    await expectStageReady(student, pageNo);
    await expect(S.word(c)).toHaveAttribute('data-mark', 'note');
    await expect(S.word(d)).toHaveAttribute('data-mark', 'mistake');
    await expect(S.tool('point')).toBeVisible();
    await shot(student, 'mushaf-late-joiner');

    // The marks of the first page came in the same sync.
    await turn(teacher, 'prev');
    await expectStageReady(student, pageNo - 1);
    await expect(S.word(a)).toHaveAttribute('data-mark', 'mistake');
    await expect(S.word(b)).toHaveAttribute('data-mark', 'tajweed');
    await closeAll([teacher, student]);
  });
});
