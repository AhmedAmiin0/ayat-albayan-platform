import { createMushafStore } from '@ab/client-core/mushaf';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { EMPTY_SNAPSHOT, type RoomSnapshot } from '../../model/room-types';
import { fakeFiles, fakeFont } from '../../mushaf/testing/mushaf-pages.fixture';
import { LEAD } from '../../mushaf/testing/mushaf-stage.fixture';
import type { RoomScreenShare } from '../../screen-share';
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

function draw(snap: Partial<RoomSnapshot>, mutedByStaff = false, share?: RoomScreenShare) {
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
      sheet={<Text>sheet</Text>}
      screen={share}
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

test('the phone screen share: the teacher’s request banner and one’s share button', async () => {
  const noop = jest.fn();
  const own = { offer: 'share', family: false, failed: false, notice: null } as const;
  const grants = { asks: [{ identity: 'g', name: 'سارة' }], sharers: [], error: null };
  const actions = { start: noop, stop: noop, request: noop, dismiss: noop };
  const answers = { allow: noop, notNow: noop, revoke: noop };
  await draw({}, false, { own: { ...own, ...actions }, grants: { ...grants, ...answers } });
  expect(screen.getByTestId('share-asks')).toBeTruthy();
  expect(screen.getByRole('button', { name: t.classroom.phoneShare.share })).toBeTruthy();
});
