import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dumpUi, shell, shot, SHOTS } from './adb';
import { flows } from './flow-list';
import type { PageShares, Step } from './device.types';

// How much of the phone the shared page gets in a lesson: the page area's visible height (its
// scroll viewport, from the view tree's bounds) over the window's height, at the emulator's own
// 360 x 800 dp, on a small phone (320 x 640 dp) and with a large font (1.3).

const BOUNDS = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/;
const RESET = 'wm size reset; settings put system font_scale 1.0';
const LOOKS = [
  { name: 'small', set: 'wm size 960x1920' },
  { name: 'font', set: 'settings put system font_scale 1.3' },
] as const;

const heightOf = (node: string): number => {
  const m = BOUNDS.exec(node);
  return m ? Number(m[4]) - Number(m[2]) : 0;
};

const nodeWith = (xml: string, id: string): string =>
  xml.match(new RegExp(`<node[^>]*resource-id="${id}"[^>]*>`))?.[0] ?? '';

const treeOf = (name: string): string => {
  dumpUi(name);
  return readFileSync(join(SHOTS, `${name}.ui.xml`), 'utf8');
};

/** Maestro's tree can lag a font change, so the phone's own tree says whether the page is up. */
const pageUp = (name: string): boolean =>
  [1, 2, 3, 4, 5].some(() => {
    const up = nodeWith(treeOf(name), 'book-where') !== '';
    shell(up ? 'true' : 'sleep 3');
    return up;
  });

/** The page area's share of the window; the screen and its view tree stay as evidence. */
export function pageShare(name: string, id = 'book-scroll'): number {
  const xml = treeOf(name);
  shot(name);
  const window = heightOf(xml.match(/<node[^>]*>/)?.[0] ?? '');
  const share = window > 0 ? heightOf(nodeWith(xml, id)) / window : 0;
  console.log(`PAGE ${name} ${id} ${(share * 100).toFixed(1)}%`);
  return share;
}

/**
 * The share now, then under each look. A change of screen or font may start the app again, so
 * `back` returns to the lesson with the book open before each reading; the phone is reset after.
 */
export function pageShares(who: string, back: Step): PageShares {
  const normal = pageShare(`${who}-page-normal`);
  const failed: string[] = [];
  const [small, font] = LOOKS.map((look) => {
    shell(`${look.set}; sleep 4`);
    failed.push(...(pageUp(`${who}-probe-${look.name}`) ? [] : flows([back])));
    const share = pageShare(`${who}-page-${look.name}`);
    shell(`${RESET}; sleep 4`);
    return share;
  });
  return { normal, small: small ?? 0, font: font ?? 0, failed };
}
