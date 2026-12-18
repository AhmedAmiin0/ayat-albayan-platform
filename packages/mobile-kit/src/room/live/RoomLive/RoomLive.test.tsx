import { createBookStore } from '@ab/client-core/books';
import { createMushafStore } from '@ab/client-core/mushaf';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { EMPTY_SNAPSHOT, type RoomSnapshot } from '../../model/room-types';
import { fakeFiles, fakeFont } from '../../mushaf/testing/mushaf-pages.fixture';
import { LEAD } from '../../mushaf/testing/mushaf-stage.fixture';
import type { PhoneBoard } from '../../board';
import { aPhoneBoard } from '../../board/testing/phone-board.fixture';
import { fakePlatform, tile } from '../../state/room-test-kit';
import { RoomLive } from './RoomLive';

const { Video } = fakePlatform();
const MUTED_LINE = `${t.classroom.mute.byStaff}\n${t.mobileRoom.mutedHint}`;

const controls = (mutedByStaff: boolean) => ({
  toggleMic: jest.fn(),
  toggleCam: jest.fn(),
  nextOutput: jest.fn(),
  openChat: jest.fn(),
  leave: jest.fn(),
  output: null,
  front: true,
  switchCamera: jest.fn(),
  mutedByStaff,
});

function draw(
  snap: Partial<RoomSnapshot>,
  mutedByStaff = false,
  board: PhoneBoard = aPhoneBoard(),
) {
  const shown: RoomSnapshot = { ...EMPTY_SNAPSHOT, status: 'connected', tiles: [tile()], ...snap };
  return render(
    <RoomLive
      snap={shown}
      Video={Video}
      controls={controls(mutedByStaff)}
      chatUnread={null}
      mushaf={{
        mushaf: createMushafStore(LEAD),
        open: false,
        canShare: false,
        onSaveMarks: null,
        students: [],
        files: fakeFiles(),
        font: fakeFont(),
      }}
      books={{
        store: createBookStore(LEAD),
        open: false,
        canShare: false,
        access: null,
        onSaveMarks: null,
        students: [],
        sheet: { shown: false, show: jest.fn(), hide: jest.fn() },
      }}
      sheet={<Text>sheet</Text>}
      board={board}
    />,
  );
}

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
  await draw({}, true);
  expect(screen.getByText(MUTED_LINE)).toBeTruthy();
});

test('the board the staff opened takes the stage in place of the videos', async () => {
  await draw({}, false, aPhoneBoard({ board: { open: true } }));
  expect(screen.getByTestId('board-stage')).toBeTruthy();
  expect(screen.queryByTestId('room-grid')).toBeNull();
});

test('switch off: an open board stays the web\'s board video in the grid, as today', async () => {
  await draw({}, false, aPhoneBoard({ enabled: false, board: { open: true } }));
  expect(screen.getByTestId('room-grid')).toBeTruthy();
  expect(screen.queryByTestId('board-stage')).toBeNull();
  expect(screen.queryByRole('button', { name: t.classroom.board.shareOn })).toBeNull();
});

test('while the board holds the stage, the hidden page offers no share button', async () => {
  await draw({}, false, aPhoneBoard({ board: { open: true } }));
  expect(screen.queryByRole('button', { name: t.mushaf.share.start })).toBeNull();
  expect(screen.queryByRole('button', { name: t.classroom.board.shareOn })).toBeNull();
});
