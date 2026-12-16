import { firstPageOfSurah } from '@ab/shared';
import type { Browser, Page } from '@playwright/test';
import { expect } from '../core/fixtures';
import { expectConnected } from './classroom-live';
import { mushaf, SEL, stagePage } from './mushaf';
import { throttle4g } from './mushaf-net';
import { measures, mushafResources, pageArrival, pageNow, tapAt } from './mushaf-probe';
import { closeAll, openStudent } from './mushaf-room';

// Timed series of the loading budgets (docs/73 «Performance tests»).

const RENDER_MEASURE = 'mushaf-render';

/**
 * A fresh student context on REGULAR_4G (HTTP cache off) per run, timed from the teacher's share
 * click to the student's first page drawn. Sharing is turned off again after each run.
 */
export async function coldFirstPage(
  browser: Browser,
  input: { teacher: Page; link: string; runs: number },
): Promise<number[]> {
  const share = mushaf(input.teacher).share;
  const out: number[] = [];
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
    await closeAll([student]);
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
 * Render time of each jump to a page never opened: the UI's own `mushaf-render` measures when it
 * records one per jump, else the page file's last byte (Resource Timing) to the page drawn.
 */
export async function renderTimes(
  pair: { teacher: Page; student: Page },
  surahs: readonly number[],
): Promise<{ samples: number[]; note: string }> {
  const fallback: number[] = [];
  for (const surah of surahs) {
    const { since, pageNo, drawn } = await jumpTo(pair, surah);
    const files = await mushafResources(pair.student);
    const file = files.findLast((r) => r.name.endsWith(`/${pageNo}.json`));
    fallback.push(drawn - (file?.end ?? since));
  }
  const own = await measures(pair.student, RENDER_MEASURE);
  const fromUi = own.length >= surahs.length;
  return fromUi
    ? { samples: own, note: `the UI measure ${RENDER_MEASURE}` }
    : { samples: fallback, note: 'page file last byte to page drawn' };
}
