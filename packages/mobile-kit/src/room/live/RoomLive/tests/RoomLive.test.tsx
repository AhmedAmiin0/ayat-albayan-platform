import { screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette, space } from '../../../../theme';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { drawRoom as draw, QUIET } from './live-kit';

const MUTED_LINE = `${t.classroom.mute.byStaff}\n${t.mobileRoom.mutedHint}`;

test('connected: the grid, the controls and the sheet, with no banner', async () => {
  await draw({});
  expect(screen.getByTestId('room-grid')).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobileRoom.controls.leave })).toBeTruthy();
  expect(screen.getByText('sheet')).toBeTruthy();
  expect(screen.queryByTestId('room-reconnecting')).toBeNull();
  expect(screen.queryByText(MUTED_LINE)).toBeNull();
});

test('reconnecting: a banner says so', async () => {
  await draw({ status: 'reconnecting' });
  expect(screen.getByTestId('room-reconnecting')).toHaveTextContent(t.classroom.reconnecting);
});

test('muted by the teacher: a notice says how to turn the mic back on', async () => {
  await draw({}, { mutedByStaff: true });
  expect(screen.getByText(MUTED_LINE)).toBeTruthy();
});

test('the board the staff opened takes the stage in place of the videos', async () => {
  await draw({}, { board: aPhoneBoard({ board: { open: true } }) });
  expect(screen.getByTestId('board-stage')).toBeTruthy();
  expect(screen.queryByTestId('room-grid')).toBeNull();
});

test("switch off: an open board stays the web's board video in the grid, as today", async () => {
  await draw({}, { board: aPhoneBoard({ enabled: false, board: { open: true } }) });
  expect(screen.getByTestId('room-grid')).toBeTruthy();
  expect(screen.queryByTestId('board-stage')).toBeNull();
  expect(screen.queryByRole('button', { name: t.classroom.board.shareOn })).toBeNull();
});

test('while the board holds the stage, the hidden page offers no share button', async () => {
  await draw({}, { board: aPhoneBoard({ board: { open: true } }) });
  expect(screen.queryByRole('button', { name: t.mushaf.share.start })).toBeNull();
  expect(screen.queryByRole('button', { name: t.classroom.board.shareOn })).toBeNull();
});

test('the phone screen share: the teacher’s request banner and one’s share button', async () => {
  const asks = [{ identity: 'g', name: 'سارة' }];
  await draw(
    {},
    {
      share: { own: { ...QUIET.own, offer: 'share' }, grants: { ...QUIET.grants, asks } },
    },
  );
  expect(screen.getByTestId('share-asks')).toBeTruthy();
  expect(screen.getByRole('button', { name: t.classroom.phoneShare.share })).toBeTruthy();
});

test('one’s own microphone off: a card in its own ground, clear of the reconnecting bar', async () => {
  const color = palette.light;
  await draw({ status: 'reconnecting' }, { micOff: { problem: 'failed', trying: false, said: 1 } });
  const card = screen.getByTestId('room-mic-failed');
  expect(card).toHaveStyle({ backgroundColor: color.badSoft });
  expect(within(card).getByText(t.mobileRoom.mic.failed)).toHaveStyle({ color: color.ink });
  expect(screen.getByTestId('room-mic')).toHaveStyle({ padding: space[2] });
});

test('the card shrinks and scrolls with large text, so the controls stay on the screen', async () => {
  await draw({}, { micOff: { problem: 'blocked', trying: false, said: 1 } });
  const card = screen.getByTestId('mic-notice-scroll');
  expect(card).toHaveStyle({ flexGrow: 0, flexShrink: 1, maxHeight: '50%' });
  expect(within(card).getByTestId('room-mic-blocked')).toBeTruthy();
  expect(within(card).queryByRole('button', { name: t.mobileRoom.controls.leave })).toBeNull();
});
