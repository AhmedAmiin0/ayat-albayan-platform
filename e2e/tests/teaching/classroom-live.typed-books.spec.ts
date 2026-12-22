import { expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { expectConnected, LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import { bookRoom, setBooksEnabled } from '../../support/teaching/books';
import { savedPageMarkCount } from '../../support/teaching/books-api';
import { setBookEnabled } from '../../support/teaching/books-seed';
import {
  closeAll,
  guestLink,
  openStudent,
  openTeacher,
  seedLiveLesson,
} from '../../support/teaching/mushaf-room';
import { seedTypedBooks, TUHFA, typedRoom } from '../../support/teaching/typed-books';

// docs/74 Phase 2 «Tests»: the teacher opens Tuhfat al-Atfal, the student follows, a word mark and
// a letter mark show live and reach the report.

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('a typed book in the live room', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(async () => {
    await setBooksEnabled(true);
    await seedTypedBooks();
    await setBookEnabled(TUHFA.id, true);
    await setSetting('report_form_v2', true);
  });
  test.afterEach(async () => {
    await setBookEnabled(TUHFA.id, false);
    await setBooksEnabled(false);
    await setSetting('report_form_v2', false);
  });

  test('open, follow, a word and a letter mark live, save to the report', async ({ browser }) => {
    test.setTimeout(180_000);
    const { lessonId } = await seedLiveLesson('طالب الكتاب المكتوب');
    const teacher = await openTeacher(browser, lessonId);
    const student = await openStudent(browser, { link: await guestLink(lessonId), name: 'سالم' });
    await expectConnected(teacher, 2);
    await expectConnected(student, 2);
    const T = typedRoom(teacher);
    const S = typedRoom(student);

    await bookRoom(teacher).button.click();
    await bookRoom(teacher).pick(TUHFA.title).click();
    for (const page of [T, S]) await expect(page.verses.first()).toBeVisible({ timeout: 20_000 });
    await shot(teacher, 'typed-teacher-open');
    await shot(student, 'typed-student-follows');

    await bookRoom(teacher).tool('mistake').click();
    await T.word('1:0:1').click();
    await expect(S.word('1:0:1')).toHaveAttribute('data-mark', 'mistake');

    await T.letters.click();
    await T.word('1:1:0').click();
    await T.letter(1).click();
    await expect(S.word('1:1:0')).toHaveAttribute('data-letters', '1:mistake');
    await expect(bookRoom(teacher).marks.getByRole('listitem')).toHaveCount(2);

    await bookRoom(teacher).saveMarks.click();
    await expect.poll(() => savedPageMarkCount(lessonId), { timeout: 15_000 }).toBe(2);
    await teacher.goto(`/teacher/report/${lessonId}`);
    const card = teacher.getByTestId('report-page-marks');
    await expect(card).toContainText(`${TUHFA.title}، البيت 1، الصدر: رَاجِي — خطأ`);
    await expect(card).toContainText('الحرف وْ');
    await closeAll([teacher, student]);
  });
});
