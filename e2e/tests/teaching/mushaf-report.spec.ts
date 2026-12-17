import { surahName } from '@ab/shared';
import { firstPageOfSurah } from '@ab/shared/mushaf';
import { ar, expect, test } from '../../support/core/fixtures';
import { setSetting } from '../../support/core/messages';
import { LIVE, MEDIA_FLAGS, shot } from '../../support/teaching/classroom-live';
import {
  expectStageReady,
  markWords,
  mushaf,
  setMushafEnabled,
} from '../../support/teaching/mushaf';
import { wordsOf } from '../../support/teaching/mushaf-probe';
import {
  matchable,
  reportMarks,
  reportPdfText,
  savedMarkCount,
} from '../../support/teaching/mushaf-report';
import {
  closeAll,
  openTeacher,
  seedLiveLesson,
  shareMushaf,
} from '../../support/teaching/mushaf-room';

// docs/73 «Saving and the report»: the save-to-report button sends one batch; the report form
// lists the words, the teacher removes one, sends, and the PDF lists the rest by surah and
// verse. The removed word is in al-Fatiha and the kept ones in al-Baqara, so the PDF check reads
// surah names (Chromium's shaped Arabic does not extract vowelled Quran words reliably).

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('word marks reach the report', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  // The marks card is part of the new report form; a draft takes the form chosen when it is made.
  test.beforeEach(async () => {
    await setMushafEnabled(true);
    await setSetting('report_form_v2', true);
  });
  test.afterEach(async () => {
    await setMushafEnabled(false);
    await setSetting('report_form_v2', false);
  });

  test('saved, listed in the form, one removed, the rest in the PDF', async ({ browser }) => {
    test.setTimeout(240_000);
    const { lessonId } = await seedLiveLesson('طالبة التقرير');
    const teacher = await openTeacher(browser, lessonId);
    await shareMushaf(teacher, []);
    const T = mushaf(teacher);

    await T.surah.selectOption('1');
    await expectStageReady(teacher, firstPageOfSurah(1));
    const [fatiha = ''] = await wordsOf(teacher, 1);
    await markWords(teacher, { tool: 'mistake', keys: [fatiha] });
    await T.surah.selectOption('2');
    await expectStageReady(teacher, firstPageOfSurah(2));
    const [b1 = '', b2 = ''] = await wordsOf(teacher, 2);
    await markWords(teacher, { tool: 'tajweed', keys: [b1] });
    await markWords(teacher, { tool: 'note', keys: [b2] });
    await expect(T.marks.getByRole('listitem')).toHaveCount(3);

    await T.saveMarks.click();
    await expect.poll(() => savedMarkCount(lessonId), { timeout: 15_000 }).toBe(3);
    // A second press is the same batch (idempotency key): still three rows.
    await T.saveMarks.click();
    await teacher.waitForTimeout(1_000);
    expect(await savedMarkCount(lessonId)).toBe(3);

    await teacher.goto(`/teacher/report/${lessonId}`);
    const form = reportMarks(teacher);
    await expect(form.items).toHaveCount(3);
    for (const key of [fatiha, b1, b2]) await expect(form.item(key)).toBeVisible();
    await shot(teacher, 'mushaf-report-form-marks');
    await form.remove(fatiha).click();
    await expect(form.items).toHaveCount(2);
    await expect(form.item(fatiha)).toHaveCount(0);

    // Attendance is all the new form needs to send.
    const v2 = ar.reports.v2;
    const attendance = teacher.getByRole('group', { name: v2.attendanceTitle });
    // The radio itself is visually hidden behind its chip; a person taps the chip's label.
    await attendance.getByText(v2.attendance.on_time, { exact: true }).click();
    await teacher.getByRole('button', { name: v2.send }).click();
    await expect(teacher.getByText(ar.reports.submitted)).toBeVisible();

    const pdf = await reportPdfText(lessonId);
    expect(pdf).toContain(matchable(surahName(2)));
    expect(pdf).not.toContain(matchable(surahName(1)));
    await closeAll([teacher]);
  });
});
