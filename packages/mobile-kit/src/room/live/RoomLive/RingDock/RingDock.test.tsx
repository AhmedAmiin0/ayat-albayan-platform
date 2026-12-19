import { render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';
import { RingDock } from './RingDock';

test("docks the app's ring buttons over the controls", async () => {
  await render(<RingDock ring={<Text testID="app-ring">ring</Text>} />);
  expect(within(screen.getByTestId('room-ring')).getByTestId('app-ring')).toBeTruthy();
});

test('draws nothing for an app without a ring (the family room)', async () => {
  await render(<RingDock ring={undefined} />);
  expect(screen.toJSON()).toBeNull();
});
