import { render, screen } from '@testing-library/react-native';
import { View as MockView } from 'react-native';
import { tile } from '../../../state/room-test-kit';
import { fakeHostPanel } from '../../host-test-kit';
import { PersonRow } from '../PersonRow';

jest.mock('../../../../ui', () => ({
  ...jest.requireActual<object>('../../../../ui'),
  MicOffIcon: () => <MockView testID="mic-off" />,
  CameraOffIcon: () => <MockView testID="cam-off" />,
}));

test('a closed mic and camera each show their icon', async () => {
  const off = tile({ micOn: false, camOn: false });
  await render(<PersonRow person={off} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.getByTestId('mic-off')).toBeTruthy();
  expect(screen.getByTestId('cam-off')).toBeTruthy();
});

test('an open mic and camera show no icon', async () => {
  const on = tile({ micOn: true, camOn: true });
  await render(<PersonRow person={on} panel={fakeHostPanel()} presence={[]} />);
  expect(screen.queryByTestId('mic-off')).toBeNull();
  expect(screen.queryByTestId('cam-off')).toBeNull();
});
