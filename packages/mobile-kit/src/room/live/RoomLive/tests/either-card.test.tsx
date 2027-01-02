import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { t } from '../../../../lib/i18n/i18n';
import { aVideo, drawRoom, QUIET, redrawRoom } from './live-kit';

// The camera's card takes the microphone's place, so the room makes the same space for either, and
// for the staff's notice.

const ROW = 56;
const share = { ...QUIET, own: { ...QUIET.own, offer: 'share' as const } };
const NO_BOARD = { ...aPhoneBoard(), canOpen: false };
const CARDS = {
  mic: { micOff: { problem: 'blocked', trying: false, said: 1 } },
  cam: { camOff: { problem: 'blocked', trying: false, pressed: true, said: 1 } },
  'mic by staff': { mutedByStaff: true },
  'cam by staff': { camByStaff: true },
} as const;
const cards = ['mic', 'cam', 'mic by staff', 'cam by staff'] as const;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 640, scale: 3, fontScale: 1 }),
}));

const styleOf = (id: string): ViewStyle =>
  StyleSheet.flatten(screen.getByTestId(id).props.style as StyleProp<ViewStyle>);

test('the camera’s line has the limits of the microphone’s', async () => {
  await drawRoom({}, CARDS.mic);
  const mic = styleOf('room-mic-blocked');
  await redrawRoom(CARDS.cam);
  expect(styleOf('room-cam-blocked')).toEqual(mic);
  expect(mic).toMatchObject({ maxHeight: '30%', minHeight: ROW, flexShrink: 1 });
});

test.each(cards)('%s: the rows fold, give way, and «more» can take its own line', async (card) => {
  await drawRoom({}, { ...CARDS[card], video: aVideo(), share, booksLeader: true });
  expect(screen.queryByRole('button', { name: t.classroom.phoneShare.share })).toBeNull();
  expect(styleOf('share-rows')).toMatchObject({ minHeight: ROW, flexShrink: 1000 });
  expect(styleOf('share-toggle')).toMatchObject({ flexShrink: 1 });
  await fireEvent.press(screen.getByRole('button', { name: t.common.more }));
  expect(screen.getByRole('button', { name: t.classroom.phoneShare.share })).toBeTruthy();
});

test.each(cards)(
  '%s, nothing behind «more»: a books row of two lines still gives way',
  async (card) => {
    await drawRoom({}, { ...CARDS[card], booksLeader: true, board: NO_BOARD });
    expect(screen.queryByRole('button', { name: t.common.more })).toBeNull();
    expect(screen.getByRole('button', { name: t.bookRoom.button.start })).toBeTruthy();
    expect(styleOf('share-rows')).toMatchObject({ minHeight: ROW, flexShrink: 1000 });
  },
);
