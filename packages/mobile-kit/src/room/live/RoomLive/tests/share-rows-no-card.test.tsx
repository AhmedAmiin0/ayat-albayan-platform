import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { aVideo, drawRoom, QUIET, redrawRoom } from './live-kit';
import { shrunk } from './yoga-shrink';

// The share rows while no card is up: only they can give way, so the round buttons stay.

const ROW = 56;
const GUEST = { identity: 'g', role: 'guest' as const };

const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: mockFontScale() }),
}));
afterEach(() => mockFontScale.mockReturnValue(1));

type Drawn = Parameters<typeof redrawRoom>[0];
const offering = (family: boolean): Drawn => ({
  video: aVideo(),
  share: { ...QUIET, own: { ...QUIET.own, family, offer: 'share' } },
});
const styleOfRows = () => {
  const style: StyleProp<ViewStyle> = screen.getByTestId('share-rows').props.style;
  return StyleSheet.flatten(style);
};

const STAGES: { on: string; drawn: Drawn; opens: boolean }[] = [
  { on: 'a book on the stage, «more» pressed', drawn: { bookOpen: true }, opens: true },
  { on: 'a book on the stage, «more» folded', drawn: { bookOpen: true }, opens: false },
  {
    on: 'the board, «more» pressed',
    drawn: { board: aPhoneBoard({ board: { open: true } }) },
    opens: true,
  },
  { on: 'the videos', drawn: {}, opens: false },
  {
    on: 'the videos, the books switched off',
    drawn: { booksLeader: false, mushafLeader: true },
    opens: false,
  },
  { on: 'the videos, no books and no mushaf', drawn: { booksLeader: false }, opens: false },
  {
    on: 'the board, only a running share under it',
    drawn: {
      booksLeader: false,
      video: undefined,
      board: aPhoneBoard({ board: { open: true } }),
      share: { ...QUIET, own: { ...QUIET.own, offer: 'stop' } },
    },
    opens: false,
  },
];
const CASES = STAGES.flatMap((stage) => [1, 1.3, 2].map((scale) => ({ ...stage, scale })));

test.each(CASES)(
  '$on, text at $scale: a teacher’s rows give up what is missing, down to one button',
  async ({ drawn, opens, scale }) => {
    mockFontScale.mockReturnValue(scale);
    const staff = { ...offering(false), booksLeader: true, ring: <Text>ring</Text> };
    await drawRoom({}, { ...staff, ...drawn });
    if (opens) await fireEvent.press(screen.getByRole('button', { name: t.common.more }));
    const { minHeight, flexShrink } = styleOfRows();
    expect(minHeight).toBe(ROW);
    const area = { full: 5 * ROW, minHeight: ROW, flexShrink: Number(flexShrink) };
    expect(shrunk([area], area.full)).toEqual([area.full]);
    for (let left = ROW; left < area.full; left += 1)
      expect(shrunk([area], left)[0]).toBeCloseTo(left);
  },
);

test('the board on the stage with nothing under it: no gap in the rows’ place', async () => {
  await drawRoom({}, { mushafLeader: true, board: aPhoneBoard({ board: { open: true } }) });
  expect(styleOfRows()).toEqual({ flexGrow: 0, flexShrink: 0 });
});

test('a pupil’s rows keep their height until a page folds them behind «more»', async () => {
  await drawRoom({}, { ...offering(true), board: aPhoneBoard({ me: GUEST }) });
  expect(styleOfRows()).toEqual({ flexGrow: 0, flexShrink: 0 });
  const page = aPhoneBoard({ me: GUEST, board: { open: true } });
  await redrawRoom({ ...offering(true), board: page });
  expect(styleOfRows()).toMatchObject({ minHeight: ROW });
});
