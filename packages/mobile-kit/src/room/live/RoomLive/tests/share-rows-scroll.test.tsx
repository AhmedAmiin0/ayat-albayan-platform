import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, ScrollView } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import type { MicOff } from '../../../model/mic';
import { aVideo, drawRoom, QUIET, redrawRoom } from './live-kit';

// The share rows under the card, on a phone with room for one button or a little more.

const BLOCKED: MicOff = { problem: 'blocked', trying: false, said: 1 };
const ROW = 56;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: 1 }),
}));

type Drawn = Parameters<typeof redrawRoom>[0];
const teacher = (more: Drawn = {}): Drawn => ({
  micOff: BLOCKED,
  video: aVideo(),
  share: { ...QUIET, own: { ...QUIET.own, offer: 'share' } },
  booksLeader: true,
  ...more,
});
const sharing = (family: boolean): Drawn => ({
  share: { ...QUIET, own: { ...QUIET.own, family, offer: 'stop' } },
  bookOpen: true,
});
const pressMore = () => fireEvent.press(screen.getByRole('button', { name: t.common.more }));

const to = jest.spyOn(ScrollView.prototype, 'scrollTo');
const toEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
const reducedMotion = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
beforeEach(() => {
  to.mockClear();
  toEnd.mockClear();
  reducedMotion.mockResolvedValue(false);
});

const layout = (part: { y?: number; height?: number }) => ({ nativeEvent: { layout: part } });

/** A new layout as React Native tells it: the area, then its content, then the folded rows. */
async function laidOut({ area, above }: { area: number; above: number }) {
  const rows = screen.getByTestId('share-rows');
  await fireEvent(rows, 'layout', layout({ height: area }));
  await fireEvent(rows, 'contentSizeChange', 360, above);
  const folded = screen.getByTestId('share-more', { includeHiddenElements: true });
  await fireEvent(folded, 'layout', layout({ y: above }));
}

test.each([
  { where: 'room for one button, «more» on its own line', area: ROW, above: 2 * ROW, y: ROW },
  { where: 'room for one button, «more» beside the first', area: ROW, above: ROW, y: ROW },
  { where: 'room for two rows, «more» on its own line', area: 2 * ROW, above: 2 * ROW, y: ROW },
  { where: 'room for a row and a half', area: 1.5 * ROW, above: ROW, y: ROW / 2 },
  { where: 'room for the first row it reveals', area: 2 * ROW, above: ROW, y: 0 },
])('$where: the press on «more» shows a new row', async ({ area, above, y }) => {
  await drawRoom({}, teacher());
  await laidOut({ area, above });
  to.mockClear();
  await pressMore();
  await laidOut({ area, above });
  expect(to.mock.calls).toEqual([[{ y, animated: true }]]);
});

test('later changes of the area leave the opened rows where the person has them', async () => {
  await drawRoom({}, teacher());
  await pressMore();
  await laidOut({ area: 2 * ROW, above: ROW });
  to.mockClear();
  await laidOut({ area: ROW, above: ROW });
  expect(to).not.toHaveBeenCalled();
  expect(toEnd).not.toHaveBeenCalled();
});

test('with reduced motion the new row shows without a movement', async () => {
  reducedMotion.mockResolvedValue(true);
  await drawRoom({}, teacher());
  await pressMore();
  await laidOut({ area: ROW, above: ROW });
  expect(to).toHaveBeenLastCalledWith({ y: ROW, animated: false });
});

test.each([
  ['a pupil', true],
  ['a teacher', false],
])('%s who shares the screen: the button that stops it is the one in sight', async (_, family) => {
  await drawRoom({}, teacher(sharing(family)));
  await fireEvent(screen.getByTestId('share-rows'), 'layout', layout({ height: ROW }));
  expect(toEnd.mock.calls).toEqual([[{ animated: false }]]);
  await laidOut({ area: ROW, above: ROW });
  expect(toEnd).toHaveBeenCalledTimes(3);
  expect(to).not.toHaveBeenCalled();
});

test('no card, the videos on the stage: a teacher who shares has the stop in sight', async () => {
  await drawRoom({}, { ...teacher(sharing(false)), micOff: undefined, bookOpen: false });
  await laidOut({ area: 2 * ROW, above: ROW });
  expect(toEnd).toHaveBeenLastCalledWith({ animated: false });
  expect(to).not.toHaveBeenCalled();
});

test('sharing, «more» pressed: the rows it reveals show, not the stop', async () => {
  await drawRoom({}, teacher(sharing(false)));
  await pressMore();
  await laidOut({ area: ROW, above: ROW });
  expect(toEnd).not.toHaveBeenCalled();
  expect(to).toHaveBeenLastCalledWith({ y: ROW, animated: true });
});

test('a board on the stage folds the opened rows: «more» is in sight again', async () => {
  await drawRoom({}, teacher());
  await pressMore();
  await laidOut({ area: ROW, above: 2 * ROW });
  await redrawRoom(teacher({ board: aPhoneBoard({ board: { open: true } }) }));
  await fireEvent(screen.getByTestId('share-rows'), 'contentSizeChange', 360, 2 * ROW);
  expect(to).toHaveBeenLastCalledWith({ y: 0, animated: false });
});
