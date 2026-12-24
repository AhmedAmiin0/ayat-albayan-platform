import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { aPhoneBoard } from '../../../board/testing/phone-board.fixture';
import { aVideo, drawRoom, QUIET } from './live-kit';

const more = () => screen.queryByRole('button', { name: t.common.more });
const videoButton = () => screen.queryByRole('button', { name: t.classroom.video.share });
const screenButton = () => screen.queryByRole('button', { name: t.classroom.phoneShare.share });
const sharing = { ...QUIET, own: { ...QUIET.own, offer: 'share' as const } };
const BOARD_ON = aPhoneBoard({ board: { open: true } });

test('with the videos on the stage every share row shows and there is no «more»', async () => {
  await drawRoom({}, { video: aVideo(), share: sharing });
  expect(videoButton()).toBeTruthy();
  expect(screen.getByRole('button', { name: t.classroom.board.shareOn })).toBeTruthy();
  expect(screenButton()).toBeTruthy();
  expect(more()).toBeNull();
});

test('the board on the stage folds the rows behind «more», which opens and closes them', async () => {
  await drawRoom({}, { board: BOARD_ON, video: aVideo(), share: sharing });
  expect(videoButton()).toBeNull();
  expect(screenButton()).toBeNull();
  const toggle = more();
  expect(toggle?.props.accessibilityState).toMatchObject({ expanded: false });
  await fireEvent.press(screen.getByRole('button', { name: t.common.more }));
  expect(videoButton()).toBeTruthy();
  expect(screenButton()).toBeTruthy();
  expect(more()?.props.accessibilityState).toMatchObject({ expanded: true });
  await fireEvent.press(screen.getByRole('button', { name: t.common.more }));
  expect(videoButton()).toBeNull();
});

test('a shared book keeps the books button beside «more»', async () => {
  await drawRoom({}, { bookOpen: true, booksLeader: true, video: aVideo() });
  expect(screen.getByRole('button', { name: t.bookRoom.button.start })).toBeTruthy();
  expect(more()).toBeTruthy();
  expect(videoButton()).toBeNull();
});

test('a running screen share keeps its stop in sight while folded', async () => {
  const running = { ...QUIET, own: { ...QUIET.own, offer: 'stop' as const } };
  await drawRoom({}, { board: BOARD_ON, share: running });
  expect(screen.getByRole('button', { name: t.classroom.phoneShare.stop })).toBeTruthy();
  expect(more()).toBeNull();
});

test('the line that the teacher allowed the share stays in sight with its button', async () => {
  const told = { ...sharing, own: { ...sharing.own, notice: t.classroom.phoneShare.allowed } };
  await drawRoom({}, { board: BOARD_ON, share: told });
  expect(screen.getByText(t.classroom.phoneShare.allowed)).toBeTruthy();
  expect(screenButton()).toBeTruthy();
});

test('nothing more to show (a watching guardian): no «more»', async () => {
  const guardian = aPhoneBoard({ me: { identity: 'g', role: 'guardian' }, board: { open: true } });
  await drawRoom({}, { board: guardian });
  expect(more()).toBeNull();
});
