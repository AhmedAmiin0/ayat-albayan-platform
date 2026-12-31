import { fireEvent, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { t } from '../../../../lib/i18n/i18n';
import type { MicOff } from '../../../model/mic';
import { aVideo, drawRoom, QUIET, redrawRoom } from './live-kit';

const P = t.classroom.phoneShare;
const BLOCKED: MicOff = { problem: 'blocked', trying: false, said: 1 };
const ROW = 56;

const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: mockFontScale() }),
}));

type Drawn = Parameters<typeof redrawRoom>[0];
/** Every share row a teacher can have, and the ring button under them. */
const full = (more: Drawn = {}): Drawn => ({
  video: aVideo(),
  ring: <Text>ring</Text>,
  share: { ...QUIET, own: { ...QUIET.own, offer: 'share' } },
  booksLeader: true,
  ...more,
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const rows = () => screen.getByTestId('share-rows');

test('under the card the opened rows scroll in what is left, the round buttons outside', async () => {
  await drawRoom({}, full({ micOff: BLOCKED }));
  await press(t.common.more);
  expect(rows()).toHaveStyle({ flexGrow: 0, flexShrink: 1, minHeight: ROW });
  expect(rows().props.persistentScrollbar).toBe(true);
  for (const name of [P.share, t.classroom.video.share, t.classroom.board.shareOn, t.common.more])
    expect(within(rows()).getByRole('button', { name })).toBeTruthy();
  expect(within(rows()).queryByText('ring')).toBeNull();
  expect(within(rows()).queryByTestId('room-controls')).toBeNull();
});

test('large text: the area never gets lower than its first button', async () => {
  mockFontScale.mockReturnValue(3);
  await drawRoom({}, full({ micOff: BLOCKED }));
  expect(rows()).toHaveStyle({ minHeight: 80 });
  mockFontScale.mockReturnValue(1);
});

test('without the card the rows give nothing up', async () => {
  await drawRoom({}, full());
  expect(rows()).toHaveStyle({ flexGrow: 0, flexShrink: 0 });
  expect(rows()).not.toHaveStyle({ minHeight: ROW });
});

test('a pupil without a share row: no gap in its place', async () => {
  await drawRoom({}, { micOff: BLOCKED, share: { ...QUIET, own: { ...QUIET.own, family: true } } });
  expect(rows()).not.toHaveStyle({ minHeight: ROW });
});

test('the card up and «more» open: a board that takes the stage folds the rows', async () => {
  await drawRoom({}, full({ micOff: BLOCKED }));
  await press(t.common.more);
  expect(screen.getByRole('button', { name: P.share })).toBeTruthy();
  await redrawRoom(full({ micOff: BLOCKED, board: aPhoneBoard({ board: { open: true } }) }));
  expect(screen.queryByRole('button', { name: P.share })).toBeNull();
});

test('a book open under the card: the books, its hide and «more» are all there, and wrap', async () => {
  await drawRoom({}, full({ micOff: BLOCKED, bookOpen: true }));
  const { button, toggle } = t.bookRoom;
  const row = within(screen.getByTestId('books-row'));
  for (const name of [button.start, toggle.hideBook])
    expect(row.getByRole('button', { name })).toBeTruthy();
  expect(within(rows()).getByRole('button', { name: t.common.more })).toBeTruthy();
  expect(screen.getByTestId('books-row')).toHaveStyle({ flexWrap: 'wrap' });
  expect(screen.getByTestId('share-top')).toHaveStyle({ flexWrap: 'wrap-reverse' });
});

test('«more» takes its own line where its label and the one beside it do not fit', async () => {
  await drawRoom({}, full({ micOff: BLOCKED }));
  expect(screen.getByTestId('share-top')).toHaveStyle({ flexWrap: 'wrap-reverse' });
  expect(screen.getByTestId('share-main')).toHaveStyle({ flexGrow: 1, flexBasis: 'auto' });
});

test('a page on the stage without the card: the opened rows keep their height', async () => {
  await drawRoom({}, full({ board: aPhoneBoard({ board: { open: true } }) }));
  await press(t.common.more);
  expect(rows()).toHaveStyle({ flexShrink: 0 });
});

test('a sheet opened from the rows: the first press counts while the keyboard is up', async () => {
  await drawRoom({}, full());
  expect(rows().props.keyboardShouldPersistTaps).toBe('always');
});
