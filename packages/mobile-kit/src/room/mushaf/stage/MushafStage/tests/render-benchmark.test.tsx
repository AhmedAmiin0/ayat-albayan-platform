import { createMushafPen, createMushafStore } from '@ab/client-core/mushaf';
import { mushafPage, MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import { render, screen } from '@testing-library/react-native';
import type { RoomMushaf } from '../../../room/room-mushaf.types';
import { fakeFiles, fakeFont } from '../../../testing/mushaf-pages.fixture';
import { BUDGET_MS, LONGEST_PAGE, ms, pageFile, timed } from '../../../testing/mushaf-bench';
import { LEAD } from '../../../testing/mushaf-stage.fixture';
import { PageText } from '../../PageText';

// docs/73 «Phone: page parse and layout ≤ 30 ms», second half: the page text of the longest page
// (133 words) rendered by React into the jest-expo host tree. This is React's render and commit
// in Node, not native layout or drawing on a phone: the staged lesson measures that.
const RENDERS = 11;
const decodeJson: (text: string) => unknown = JSON.parse;

// Jest runs suites side by side, so a warm render's time also measures the other workers: the
// fastest warm render is held to the budget, and the median and slowest are printed beside it.
test('the longest page text renders within 30 ms (fastest warm render)', async () => {
  const page = mushafPage.parse(decodeJson(pageFile(LONGEST_PAGE)));
  const mushaf = createMushafStore(LEAD);
  const room: RoomMushaf = {
    mushaf,
    open: true,
    canShare: true,
    onSaveMarks: null,
    students: [],
    files: fakeFiles(),
    font: fakeFont(),
  };
  const pen = createMushafPen(mushaf);
  const ui = <PageText room={room} pen={pen} page={page} face={MUSHAF_FONT_FAMILY} />;
  const times: number[] = [];
  for (let i = 0; i < RENDERS; i += 1) {
    times.push(await timed(() => render(ui)));
    expect(screen.getAllByRole('link').length).toBeGreaterThan(100);
    await screen.unmount();
  }
  const [cold = Infinity, ...warm] = times;
  const median = warm.toSorted((a, b) => a - b)[Math.floor(warm.length / 2)] ?? Infinity;
  const fastest = Math.min(...warm);
  const summary = {
    cold: ms(cold),
    warmFastest: ms(fastest),
    warmMedian: ms(median),
    warmMax: ms(Math.max(...warm)),
  };
  process.stdout.write(`mushaf phone page-text render ms (page 585): ${JSON.stringify(summary)}\n`);
  expect(fastest).toBeLessThanOrEqual(BUDGET_MS);
});
