import { MUSHAF_MESSAGE_MAX_BYTES } from '@ab/shared/mushaf';
import type { Page } from '@playwright/test';
import { expect } from '../core/fixtures';
import { mushaf, turn, turnSel, wordSel } from './mushaf';
import { measured } from './mushaf-perf';
import {
  burst,
  markArrival,
  markedCount,
  pageArrival,
  pointArrival,
  sentPackets,
  tapAt,
  wordsOf,
} from './mushaf-probe';

// Timed series of the live budgets, teacher → student. Each sample: the click stamped in the
// teacher's page, the DOM change stamped in the student's page (one machine, one clock).

interface Pair {
  teacher: Page;
  student: Page;
  samples: number;
}

/** Alternating kinds on one word, so every tap changes its mark. */
export async function markLatencies(pair: Pair, key: string): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < pair.samples; i += 1) {
    const kind = i % 2 === 0 ? 'mistake' : 'tajweed';
    await mushaf(pair.teacher).tool(kind).click();
    const since = await tapAt(pair.teacher, wordSel(key));
    out.push((await markArrival(pair.student, { key, kind }, { since })) - since);
  }
  return out;
}

/** The teacher's pointer moving between two words. */
export async function pointLatencies(pair: Pair, keys: [string, string]): Promise<number[]> {
  const out: number[] = [];
  await mushaf(pair.teacher).tool('point').click();
  for (let i = 0; i < pair.samples; i += 1) {
    const key = keys[i % 2] ?? keys[0];
    const since = await tapAt(pair.teacher, wordSel(key));
    out.push((await pointArrival(pair.student, { key, who: 'teacher' }, { since })) - since);
  }
  return out;
}

/** Page turns forward, `gapMs` apart so the prefetch of the next page has run. */
export async function turnLatencies(pair: Pair, gapMs: number): Promise<number[]> {
  const out: number[] = [];
  let pageNo = Number(await mushaf(pair.teacher).stage.getAttribute('data-page'));
  for (let i = 0; i < pair.samples; i += 1) {
    await pair.teacher.waitForTimeout(gapMs);
    const since = await tapAt(pair.teacher, turnSel('next'));
    pageNo += 1;
    out.push((await pageArrival(pair.student, pageNo, { since })) - since);
  }
  return out;
}

/** On a fresh page, `marks` different words marked within one second: how many never arrived. */
export async function burstLost(pair: Omit<Pair, 'samples'>, marks: number): Promise<number> {
  await turn(pair.teacher, 'next');
  await mushaf(pair.teacher).tool('mistake').click();
  const sels = (await wordsOf(pair.teacher, marks)).map(wordSel);
  await burst(pair.teacher, { sels, gapMs: Math.floor(1_000 / marks) });
  await expect
    .poll(() => markedCount(pair.student), { timeout: 5_000 })
    .toBe(marks)
    .catch(() => undefined);
  return marks - (await markedCount(pair.student));
}

/** No packet seen on the topic counts as a missed budget, never as a pass. */
const NO_PACKET = Number.MAX_SAFE_INTEGER;

/** The largest live message the teacher sent (JSON inside the packet; `sync` chunks aside). */
export async function liveMessageEntry(teacher: Page): Promise<ReturnType<typeof measured>> {
  const live = (await sentPackets(teacher)).filter((p) => !p.json.startsWith('{"t":"sync"'));
  const sizes = live.map((p) => p.m);
  const packet = Math.max(0, ...live.map((p) => p.n));
  return measured({
    value: sizes.length > 0 ? Math.max(...sizes) : NO_PACKET,
    limit: MUSHAF_MESSAGE_MAX_BYTES,
    unit: 'bytes',
    n: live.length,
    note: `largest JSON message on topic mushaf; whole LiveKit packet up to ${packet} bytes`,
  });
}
