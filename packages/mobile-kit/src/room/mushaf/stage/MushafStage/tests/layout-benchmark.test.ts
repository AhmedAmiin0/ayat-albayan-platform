import { pageSections } from '@ab/client-core/mushaf';
import { PAGE_COUNT } from '@ab/shared';
import { MUSHAF_SET, mushafPage, toWordKey } from '@ab/shared/mushaf';
import { palette } from '../../../../../theme';
import { wordLabel, wordStyle } from '../../../look';

// docs/73 «Phone: page parse and layout ≤ 30 ms in a jest benchmark»: the real generated page
// files, parsed through the zod contract and laid out with what the phone view computes per page
// (the runs, then each word's key, spoken label and look).
interface Fs {
  readFileSync(path: string, encoding: 'utf8'): string;
}
const fs = jest.requireActual<Fs>('fs');
declare const __dirname: string;
const SET_DIR = `${__dirname}/../../../../../../../../apps/family-web/public/mushaf/${MUSHAF_SET}`;
const BUDGET_MS = 30;
const ROUNDS = 3;
const PLAIN = { mark: null, shaded: false, pointer: null } as const;
const decodeJson: (text: string) => unknown = JSON.parse;

function layOut(text: string): number {
  const page = mushafPage.parse(decodeJson(text));
  let words = 0;
  for (const section of pageSections(page)) {
    for (const ayah of section.ayat) {
      ayah.w.forEach((w, i) => {
        const key = toWordKey(ayah.s, ayah.a, i + 1);
        wordLabel(PLAIN, { word: key, text: w });
        wordStyle(PLAIN, palette.light);
        words += 1;
      });
    }
  }
  return words;
}

const p95 = (values: number[]): number =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1] ?? Infinity;

test('every page parses and lays out within 30 ms (p95), the longest page included', () => {
  const files = Array.from({ length: PAGE_COUNT }, (_, i) =>
    fs.readFileSync(`${SET_DIR}/${i + 1}.json`, 'utf8'),
  );
  const longer = (at: number, text: string, i: number) =>
    text.length > (files[at]?.length ?? 0) ? i : at;
  const longest = files.reduce(longer, 0);
  files.forEach(layOut);
  const times: number[] = [];
  for (let round = 0; round < ROUNDS; round += 1) {
    files.forEach((text) => {
      const start = performance.now();
      layOut(text);
      times.push(performance.now() - start);
    });
  }
  const longestStart = performance.now();
  const words = layOut(files[longest] ?? '');
  const longestMs = performance.now() - longestStart;
  const max = Math.max(...times);
  const summary = { p95: p95(times), max, longestPage: longest + 1, longestMs, words };
  process.stdout.write(`mushaf phone layout: ${JSON.stringify(summary)}\n`);
  expect(summary.p95).toBeLessThanOrEqual(BUDGET_MS);
  expect(longestMs).toBeLessThanOrEqual(BUDGET_MS);
});
