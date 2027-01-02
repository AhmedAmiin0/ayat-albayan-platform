import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { fakePlatform, tile } from '../../state/room-test-kit';
import type { RoomTile } from '../../model/room-types';
import { ParticipantGrid } from './ParticipantGrid';

const S = t.classroom.stage;
const { Video } = fakePlatform();
const ME = tile({ key: 'me:camera', local: true, name: 'Me' });
const SHARE = tile({ key: 'p1:screen', screen: true, video: {} });

function draw(tiles: readonly RoomTile[]) {
  const actions = { front: true, switchCamera: jest.fn(), switching: false };
  return render(<ParticipantGrid tiles={tiles} Video={Video} actions={actions} />).then(
    () => actions,
  );
}

test('alone in the room: one tile and the waiting line', async () => {
  await draw([ME]);
  expect(screen.getByTestId('room-tile-me:camera')).toBeTruthy();
  expect(screen.getByText(t.classroom.waiting)).toBeTruthy();
});

test('with someone else: both tiles and no waiting line', async () => {
  await draw([ME, tile()]);
  expect(screen.getByTestId('room-tile-p1:camera')).toBeTruthy();
  expect(screen.queryByText(t.classroom.waiting)).toBeNull();
});

test('zooming a share gives it the whole grid until it is shrunk back', async () => {
  await draw([ME, tile(), SHARE]);
  await fireEvent.press(screen.getByRole('button', { name: S.maximize }));
  expect(screen.queryByTestId('room-tile-me:camera')).toBeNull();
  expect(screen.queryByTestId('room-tile-p1:camera')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: S.minimize }));
  expect(screen.getByTestId('room-tile-me:camera')).toBeTruthy();
});

test('the zoom ends when the share stops', async () => {
  await draw([ME, SHARE]);
  await fireEvent.press(screen.getByRole('button', { name: S.maximize }));
  await screen.rerender(
    <ParticipantGrid
      tiles={[ME]}
      Video={Video}
      actions={{ front: true, switchCamera: jest.fn(), switching: false }}
    />,
  );
  expect(screen.getByTestId('room-tile-me:camera')).toBeTruthy();
  expect(screen.getByText(t.classroom.waiting)).toBeTruthy();
});

test('tapping a camera makes it big for this viewer; «إرجاع» returns to the grid', async () => {
  const teacher = tile({ key: 't:camera', identity: 't', name: 'أبرار', role: 'teacher' });
  await draw([ME, teacher]);
  const hint = t.classroom.video.enlarge.replace('{name}', 'أبرار');
  const body = screen.getAllByRole('button').find((b) => b.props.accessibilityHint === hint);
  if (!body) throw new Error('the teacher tile is not pressable');
  await fireEvent.press(body);
  expect(screen.queryByTestId('room-tile-me:camera')).toBeNull();
  expect(screen.getByTestId('room-tile-t:camera')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.classroom.video.back }));
  expect(screen.getByTestId('room-tile-me:camera')).toBeTruthy();
});

const UPRIGHT = { camOn: true, video: {}, ratio: 9 / 16 };
const WIDE = { camOn: true, video: {}, ratio: 16 / 9 };
const laidOut = (width: number, height: number) =>
  fireEvent(screen.getByTestId('room-grid'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
const direction = () =>
  StyleSheet.flatten(screen.getByTestId('room-row').props.style).flexDirection;

test('two upright phones stand beside each other, the other person first', async () => {
  await draw([tile({ ...ME, ...UPRIGHT }), tile(UPRIGHT)]);
  expect(direction()).toBe('row');
  const order = within(screen.getByTestId('room-row')).getAllByTestId(/^room-tile-/);
  expect(order.map((x) => x.props.testID)).toEqual(['room-tile-p1:camera', 'room-tile-me:camera']);
});

test('two wide pictures stack', async () => {
  await draw([tile({ ...ME, ...WIDE }), tile(WIDE)]);
  expect(direction()).toBe('column');
});

test('the room that is left decides, and the tiles are kept as it turns', async () => {
  await draw([tile({ ...ME, ...UPRIGHT }), tile(WIDE)]);
  await laidOut(360, 640);
  expect(direction()).toBe('column');
  const mine = screen.getByTestId('room-tile-me:camera');
  await laidOut(360, 205);
  expect(direction()).toBe('row');
  expect(screen.getByTestId('room-tile-me:camera')).toBe(mine);
});

test('somebody comes in: one’s own picture is not drawn anew', async () => {
  const mine = tile({ ...ME, ...UPRIGHT });
  const actions = await draw([mine]);
  const drawn = screen.getByTestId('room-tile-me:camera');
  await screen.rerender(
    <ParticipantGrid tiles={[mine, tile(UPRIGHT)]} Video={Video} actions={actions} />,
  );
  expect(screen.getByTestId('room-tile-p1:camera')).toBeTruthy();
  expect(screen.getByTestId('room-tile-me:camera')).toBe(drawn);
});
