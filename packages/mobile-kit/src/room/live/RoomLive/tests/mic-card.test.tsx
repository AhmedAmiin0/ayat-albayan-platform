import { fireEvent, screen, within, type RenderResult } from '@testing-library/react-native';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { t } from '../../../../lib/i18n/i18n';
import { palette, shape, type } from '../../../../theme';
import type { MicOff } from '../../../model/mic';
import { aVideo, drawRoom, QUIET, redrawRoom } from './live-kit';

const M = t.mobileRoom.mic;
const P = t.classroom.phoneShare;
const BLOCKED: MicOff = { problem: 'blocked', trying: false, said: 1 };
type Host = ReturnType<RenderResult['getByTestId']>;

// jest-expo's window reports fontScale 2: each test sets the scale it reads.
const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: mockFontScale() }),
}));

const styleOf = (node: Host): ViewStyle =>
  StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>);
const button = (name: string) => screen.getByRole('button', { name });

/** Its views up to the room's column, the outermost last. */
function boxesOf(node: Host): Host[] {
  const up: Host[] = [];
  const column = screen.getByTestId('room-column');
  for (let at: Host | null = node; at && at !== column; at = at.parent) up.push(at);
  return up;
}

/** A teacher's room at its fullest: a pupil's request, every share row, the ring button. */
const full = (micOff?: MicOff): Parameters<typeof redrawRoom>[0] => ({
  ...(micOff ? { micOff } : {}),
  video: aVideo(),
  ring: <Text>ring</Text>,
  share: {
    own: { ...QUIET.own, offer: 'share' },
    grants: { ...QUIET.grants, asks: [{ identity: 'g', name: 'x' }] },
  },
});
const fullRoom = (micOff?: MicOff) => drawRoom({}, full(micOff));

test('a long line takes 30 % of the room at most', async () => {
  await fullRoom(BLOCKED);
  const { maxHeight, flexShrink } = styleOf(screen.getByTestId('room-mic-blocked'));
  expect({ maxHeight, flexShrink }).toEqual({ maxHeight: '30%', flexShrink: 1 });
});

test.each([1, 2, 2.76])(
  'text at %s: a line of one row stands over its least height, so rounding never stops the rows',
  async (scale) => {
    mockFontScale.mockReturnValue(scale);
    await fullRoom(BLOCKED);
    const { minHeight, paddingTop, paddingBottom } = styleOf(
      screen.getByTestId('room-mic-blocked'),
    );
    const row = Math.max(shape.control.touch, type.lineHeight(type.size.sm) * scale);
    expect(Number(paddingTop) + row + Number(paddingBottom)).toBeGreaterThanOrEqual(
      Number(minHeight) + 1,
    );
  },
);

test('only the line scrolls; its button and the cross stand outside, in parts that never shrink', async () => {
  await fullRoom(BLOCKED);
  const line = within(screen.getByTestId('mic-notice-scroll'));
  expect(line.getByText(M.blocked)).toBeTruthy();
  expect(line.queryByRole('button')).toBeNull();
  const fix = boxesOf(button(t.mobileRoom.permission.openSettings));
  expect(fix.some((box) => box.props.style && styleOf(box).flexShrink)).toBe(false);
  expect(button(t.common.close)).toBeTruthy();
});

test.each([1, 2.76])(
  'text at %s: the line keeps at least one line and the cross',
  async (scale) => {
    mockFontScale.mockReturnValue(scale);
    await fullRoom(BLOCKED);
    const { minHeight, paddingTop } = styleOf(screen.getByTestId('room-mic-blocked'));
    const inside = Number(minHeight) - Number(paddingTop);
    expect(inside).toBeGreaterThanOrEqual(shape.control.touch);
    expect(inside).toBeGreaterThanOrEqual(type.lineHeight(type.size.sm) * scale);
  },
);

test('while the card shows the share rows fold behind «more»; the request and ring stay', async () => {
  await fullRoom(BLOCKED);
  expect(screen.getByTestId('share-asks')).toBeTruthy();
  expect(screen.getByText('ring')).toBeTruthy();
  expect(screen.queryByRole('button', { name: P.share })).toBeNull();
  await fireEvent.press(button(t.common.more));
  expect(button(P.share)).toBeTruthy();
});

test('each card comes with the rows folded, also after «more» was open under the one before', async () => {
  await fullRoom(BLOCKED);
  await fireEvent.press(button(t.common.more));
  await redrawRoom(full());
  expect(button(P.share)).toBeTruthy();
  await redrawRoom(full(BLOCKED));
  expect(screen.queryByRole('button', { name: P.share })).toBeNull();
});

test('«more» open under a page: a card that comes then folds the rows too', async () => {
  const board = aPhoneBoard({ board: { open: true } });
  await drawRoom({}, { ...full(), board });
  await fireEvent.press(button(t.common.more));
  await redrawRoom({ ...full(BLOCKED), board });
  expect(screen.queryByRole('button', { name: P.share })).toBeNull();
});

test('a pupil’s share row is as high as «more»: it stays in sight', async () => {
  const own = { ...QUIET.own, family: true, offer: 'pending' as const };
  await drawRoom({}, { micOff: BLOCKED, share: { ...QUIET, own } });
  expect(screen.getByText(P.waiting)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.common.more })).toBeNull();
});

test('without the card the rows show as before', async () => {
  await fullRoom();
  expect(button(P.share)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.common.more })).toBeNull();
  expect(screen.queryByTestId('mic-notice-scroll')).toBeNull();
});

test('one card in its own ground, ink on it', async () => {
  await drawRoom({ status: 'reconnecting' }, { micOff: { ...BLOCKED, problem: 'failed' } });
  const color = palette.light;
  expect(screen.getByTestId('room-mic-failed')).toHaveStyle({ backgroundColor: color.badSoft });
  expect(screen.getByTestId('mic-notice-fix')).toHaveStyle({ backgroundColor: color.badSoft });
  expect(screen.getByText(M.failed)).toHaveStyle({ color: color.ink });
});
