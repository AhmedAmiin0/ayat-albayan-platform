import { firstPageOfSurah } from '@ab/shared/mushaf';
import type { Browser, Page } from '@playwright/test';
import { ar, expect } from '../core/fixtures';
import { expectConnected } from './classroom-live';
import { expectStageReady, mushaf, SEL, stagePage } from './mushaf';
import { throttle4g } from './mushaf-net';
import { measures, pageArrival, pageNow, tapAt } from './mushaf-probe';
import { closeAll, openStudent } from './mushaf-room';

// Timed series of the loading budgets (docs/73 «Performance tests»).

const RENDER_MEASURE = 'mushaf-render';

/**
 * A fresh student context on REGULAR_4G (HTTP cache off) per run, timed from the teacher's share
 * click to the student's first page drawn. Sharing is turned off again after each run.
 * Throttling starts once the student app is loaded and connected, so a sample times the lazy
 * page stage, the page file and the font, not the app's own first load.
 */
export async function coldFirstPage(
  browser: Browser,
  input: { teacher: Page; link: string; runs: number },
): Promise<number[]> {
  const share = mushaf(input.teacher).share;
  const out: number[] = [];
  // Each cold run starts in a room of two: the teacher waits alone first.
  const alone = input.teacher.getByText(ar.classroom.waiting);
  await expect(alone).toBeVisible({ timeout: 45_000 });
  for (let i = 0; i < input.runs; i += 1) {
    const student = await openStudent(browser, { link: input.link, name: `طالبة ${i + 1}` });
    await throttle4g(student);
    await expectConnected(student, 2);
    const since = await tapAt(input.teacher, SEL.share);
    await expect(share).toHaveAttribute('aria-pressed', 'true');
    const pageNo = await stagePage(input.teacher);
    out.push((await pageArrival(student, pageNo, { since, timeout: 20_000 })) - since);
    await share.click();
    await expect(share).toHaveAttribute('aria-pressed', 'false');
    // livekit-client sends Leave only on beforeunload/pagehide; a bare context close leaves the
    // student in the room until its timeout and the next run would count three.
    await student.close({ runBeforeUnload: true });
    await closeAll([student]);
    await expect(alone).toBeVisible({ timeout: 45_000 });
  }
  return out;
}

/** The teacher picks `surah`; when the student drew its first page (epoch ms). */
export async function jumpTo(pair: { teacher: Page; student: Page }, surah: number) {
  const since = await pageNow(pair.teacher);
  await mushaf(pair.teacher).surah.selectOption(String(surah));
  const pageNo = firstPageOfSurah(surah);
  return { since, pageNo, drawn: await pageArrival(pair.student, pageNo, { since }) };
}

/**
 * Render time of each page the teacher opens alone in a shared room: the UI's own `mushaf-render`
 * measure. One client per runner, as in a lesson where each side has its own device; with the
 * student's tab rendering the same page at the same moment, a sample also timed the other tab.
 */
export async function soloRenderTimes(
  teacher: Page,
  surahs: readonly number[],
): Promise<{ samples: number[]; note: string }> {
  const ui = mushaf(teacher);
  await ui.share.click();
  await expectStageReady(teacher);
  const before = (await measures(teacher, RENDER_MEASURE)).length;
  for (const surah of surahs) {
    await ui.surah.selectOption(String(surah));
    await expectStageReady(teacher, firstPageOfSurah(surah));
  }
  const all = () => measures(teacher, RENDER_MEASURE);
  await expect
    .poll(async () => (await all()).length)
    .toBeGreaterThanOrEqual(before + surahs.length);
  await ui.share.click();
  await expect(ui.share).toHaveAttribute('aria-pressed', 'false');
  return { samples: (await all()).slice(before), note: `the UI measure ${RENDER_MEASURE}, alone` };
}
