import type { Page } from '@playwright/test';
import { z } from 'zod';
import { expect } from '../core/fixtures';
import { PROBE_JS } from './mushaf-probe.script';

// Node side of the in-page probe (mushaf-probe.script.ts): every answer crosses the page boundary
// and is parsed with zod.

const P = 'window.__mushafProbe';
const arg = (value: unknown): string => JSON.stringify(value);

async function inPage<T>(page: Page, call: string, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await page.evaluate(`${P}.${call}`));
}

/** Before the first navigation of `page`. */
export async function installProbe(page: Page): Promise<void> {
  await page.addInitScript({ content: PROBE_JS });
}

const stamp = z.number({ error: 'the element to tap is not on the page' });

/** Clicks the element of `sel` and returns the click's epoch time. */
export const tapAt = (page: Page, sel: string): Promise<number> =>
  inPage(page, `tap(${arg(sel)})`, stamp);

/** Clicks each selector `gapMs` apart inside the page; the click times. */
export const burst = (page: Page, input: { sels: string[]; gapMs: number }): Promise<number[]> =>
  inPage(page, `burst(${arg(input)})`, z.array(stamp));

/** Word keys of the drawn page, in reading order. */
export async function wordKeys(page: Page): Promise<string[]> {
  const keys = await inPage(page, 'keys()', z.array(z.string().nullable()));
  return keys.filter((k): k is string => k !== null);
}

/** The first `n` words of the drawn page (fails when it has fewer). */
export async function wordsOf(page: Page, n: number): Promise<string[]> {
  const keys = await wordKeys(page);
  if (keys.length < n) throw new Error(`the page has ${keys.length} words, ${n} needed`);
  return keys.slice(0, n);
}

/** Word `i` (0-based) of the drawn page. */
export async function wordAt(page: Page, i: number): Promise<string> {
  const key = (await wordsOf(page, i + 1))[i];
  if (key === undefined) throw new Error(`no word ${i}`);
  return key;
}

/** Words carrying a mark right now. */
export const markedCount = (page: Page): Promise<number> => inPage(page, 'marked()', z.number());

interface Arrival {
  k: string;
  a: string | null;
  v: string;
  r: string | null;
  since: number;
}

/** When `page` first showed the state `q` (epoch ms, at or after `q.since`); waits `timeout`. */
async function arrivalOf(page: Page, q: Arrival, timeout: number): Promise<number> {
  const call = `arrival(${arg(q)})`;
  const read = () => inPage(page, call, z.number().nullable());
  await expect.poll(read, { timeout, intervals: [5, 10, 25, 50] }).not.toBeNull();
  return inPage(page, call, z.number());
}

interface At {
  since: number;
  timeout?: number;
}

const wait = (at: At): number => at.timeout ?? 10_000;

export const markArrival = (page: Page, w: { key: string; kind: string }, at: At) =>
  arrivalOf(page, { k: w.key, a: 'data-mark', v: w.kind, r: null, since: at.since }, wait(at));

export const pointArrival = (page: Page, w: { key: string; who: string }, at: At) =>
  arrivalOf(page, { k: w.key, a: 'data-pointed', v: w.who, r: null, since: at.since }, wait(at));

/** The stage shows `pageNo` with its text and font drawn. */
export const pageArrival = (page: Page, pageNo: number, at: At) =>
  arrivalOf(page, { k: 'stage', a: null, v: String(pageNo), r: 'true', since: at.since }, wait(at));

const packet = z.object({
  t: z.number(),
  n: z.number(),
  m: z.number(),
  json: z.string(),
  raw: z.string(),
});

/** Every packet `page` sent on the `mushaf` topic, oldest first. */
export const sentPackets = (page: Page): Promise<z.infer<typeof packet>[]> =>
  inPage(page, 'sent', z.array(packet));

/** Sends raw packet bytes on this page's open reliable channel; false when it has none. */
export const replayPacket = (page: Page, raw: string): Promise<boolean> =>
  inPage(page, `replay(${arg(raw)})`, z.boolean());

const resource = z.object({ name: z.string(), end: z.number() });

/** Resource Timing of every mushaf file `page` fetched: URL and epoch time of its last byte. */
export const mushafResources = (page: Page): Promise<z.infer<typeof resource>[]> =>
  inPage(page, 'resources()', z.array(resource));

/** Durations (ms) of the performance measures named `name` that the page recorded. */
export const measures = (page: Page, name: string): Promise<number[]> =>
  inPage(page, `measures(${arg(name)})`, z.array(z.number()));

/** The current epoch time inside `page`. */
export const pageNow = (page: Page): Promise<number> => inPage(page, 'now()', z.number());
