import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { fakeHostPanel } from '../../host-test-kit';
import { ParticipantsPanel } from '../ParticipantsPanel';

const show = (ring?: ReactNode) =>
  render(
    <ParticipantsPanel
      open
      panel={fakeHostPanel()}
      onClose={jest.fn()}
      presence={[]}
      onBrowser={null}
      board={null}
      ring={ring}
    />,
  );

test("the app's ring buttons for whoever is not in yet sit under the people (docs/79 §3)", async () => {
  await show(<Text testID="app-ring">ring</Text>);
  expect(screen.getByTestId('room-ring')).toBeTruthy();
  expect(screen.getByTestId('app-ring')).toBeTruthy();
});

test('no ring slot from an app without one (the family room)', async () => {
  await show();
  expect(screen.queryByTestId('room-ring')).toBeNull();
});
