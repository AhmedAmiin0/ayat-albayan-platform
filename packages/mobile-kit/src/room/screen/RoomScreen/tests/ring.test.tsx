import { act, fireEvent, render, screen } from '@testing-library/react-native';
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

test("the people list carries the app's ring buttons (docs/79 §3: inside the room)", async () => {
  const fetchJoin = jest.fn(async () => ({ ...CREDS, role: 'teacher' as const }));
  await render(
    withInsets(
      <RoomScreen
        platform={p}
        target={LESSON}
        onExit={jest.fn()}
        fetchJoin={fetchJoin}
        ring={<Text testID="app-ring">ring</Text>}
      />,
    ),
  );
  await press(t.mobileRoom.preview.join);
  await act(async () => p.client.push({ status: 'connected', tiles: [me] }));
  await press(t.mobileRoom.count.replace('{n}', '1'));
  expect(screen.getByTestId('app-ring')).toBeTruthy();
});
