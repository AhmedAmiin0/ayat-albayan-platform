import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import {
  CREDS,
  fakePlatform,
  LESSON,
  tile,
  withInsets,
  type FakePlatform,
} from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { RoomScreen } from '../RoomScreen';

let p: FakePlatform;
const press = async (label: string) =>
  fireEvent.press(await screen.findByRole('button', { name: label }));
const me = tile({ key: 'me:camera', identity: 'teacher-1', role: 'teacher', local: true });

beforeEach(() => {
  p = fakePlatform();
});

/** Joins the lesson as its teacher and comes into the live room. */
async function enter(ring?: ReactNode) {
  const fetchJoin = jest.fn(async () => ({ ...CREDS, role: 'teacher' as const }));
  await render(
    withInsets(
      <RoomScreen
        platform={p}
        target={LESSON}
        onExit={jest.fn()}
        fetchJoin={fetchJoin}
        ring={ring}
      />,
    ),
  );
  await press(t.mobileRoom.preview.join);
  await act(async () => p.client.push({ status: 'connected', tiles: [me] }));
}

test('the ring buttons dock over the controls, not in the people list (docs/79 §3)', async () => {
  await enter(<Text testID="app-ring">ring</Text>);
  expect(within(screen.getByTestId('room-ring')).getByTestId('app-ring')).toBeTruthy();
  await press(t.mobileRoom.count.replace('{n}', '1'));
  expect(screen.getAllByTestId('app-ring')).toHaveLength(1);
});

test('no ring slot from an app without one (the family room)', async () => {
  await enter();
  expect(screen.queryByTestId('room-ring')).toBeNull();
});
