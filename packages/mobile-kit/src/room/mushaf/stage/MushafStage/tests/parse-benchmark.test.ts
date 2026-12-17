import { ayahWords, pageSections } from '@ab/client-core/mushaf';
import { PAGE_COUNT } from '@ab/shared';
import { mushafPage } from '@ab/shared/mushaf';
import { palette } from '../../../../../theme';
import { wordLabel, wordStyle } from '../../../look';
import { BUDGET_MS, LONGEST_PAGE, ms, p95, pageFile, timed } from '../../../testing/mushaf-bench';

// docs/73 «Phone: page parse and layout ≤ 30 ms», first half: the real page files parsed through
// the zod contract and shaped into what the view draws (runs, word keys, spoken labels, looks).
// The drawing itself is timed apart, in render-benchmark.test.tsx.
const ROUNDS = 3;
const PLAIN = { mark: null, shaded: false, pointer: null } as const;
const decodeJson: (text: string) => unknown = JSON.parse;

function parseAndShape(text: string): number {
  const page = mushafPage.parse(decodeJson(text));
  const words = pageSections(page).flatMap((s) => s.ayat.flatMap(ayahWords));
  words.forEach((w) => {
    wordLabel(PLAIN, { word: w.key, text: w.text });
    wordStyle(PLAIN, palette.light);
  });
  return words.length;
}

test('every page parses and is shaped for drawing within 30 ms (p95), the longest included', async () => {
  const files = Array.from({ length: PAGE_COUNT }, (_, i) => pageFile(i + 1));
  files.forEach(parseAndShape);
  const times: number[] = [];
  for (let round = 0; round < ROUNDS; round += 1) {
    for (const text of files) times.push(await timed(() => parseAndShape(text)));
  }
  const longest = await timed(() => parseAndShape(pageFile(LONGEST_PAGE)));
  const summary = { p95: ms(p95(times)), max: ms(Math.max(...times)), page585: ms(longest) };
  process.stdout.write(`mushaf phone parse+shape ms: ${JSON.stringify(summary)}\n`);
  expect(summary.p95).toBeLessThanOrEqual(BUDGET_MS);
  expect(longest).toBeLessThanOrEqual(BUDGET_MS);
});
