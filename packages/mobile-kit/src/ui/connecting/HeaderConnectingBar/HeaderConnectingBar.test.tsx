import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { ConnectivityStore } from '../../../lib/connectivity/connectivity-store';
import { useBarSlotClaimed } from '../bar-slot';
import { useScreenFocused } from '../use-screen-focus';
import { HeaderConnectingBar } from './HeaderConnectingBar';

// The bar under a screen's large title shows only while that screen is focused, and while it shows
// it holds the slot so the top bar steps aside.
jest.mock('../use-screen-focus/use-screen-focus', () => ({ useScreenFocused: jest.fn() }));
jest.mock('../../../lib/connectivity/connectivity', () => ({
  connectivity: jest
    .requireActual('../../../lib/connectivity/connectivity-store')
    .createConnectivity({ probe: () => new Promise(() => undefined), setOnline: () => undefined }),
}));
jest.useFakeTimers();
const focused = jest.mocked(useScreenFocused);

function SlotProbe() {
  return <Text testID="slot">{useBarSlotClaimed() ? 'claimed' : 'free'}</Text>;
}

async function mount(isFocused: boolean) {
  focused.mockReturnValue(isFocused);
  await render(
    <>
      <HeaderConnectingBar />
      <SlotProbe />
    </>,
  );
}

const slot = () => screen.getByTestId('slot');

test('a focused screen takes the bar slot', async () => {
  await mount(true);
  expect(slot()).toHaveTextContent('claimed');
});

test('an unfocused screen shows no bar and leaves the slot free', async () => {
  await mount(false);
  expect(slot()).toHaveTextContent('free');
  expect(screen.queryByTestId('connecting-bar-frame')).toBeNull();
});

test('the slot follows the screen focus', async () => {
  await mount(true);
  focused.mockReturnValue(false);
  await screen.rerender(
    <>
      <HeaderConnectingBar />
      <SlotProbe />
    </>,
  );
  expect(slot()).toHaveTextContent('free');
});

test('unmounting gives the slot back', async () => {
  await mount(true);
  await act(async () => screen.unmount());
  const probe = await render(<SlotProbe />);
  expect(probe.getByTestId('slot')).toHaveTextContent('free');
});

test('a focused screen shows the bar while the app reconnects', async () => {
  const { connectivity } = jest.requireMock<{
    connectivity: ConnectivityStore;
  }>('../../../lib/connectivity/connectivity');
  connectivity.reportFailure();
  jest.advanceTimersByTime(1000);
  await mount(true);
  await act(async () => undefined);
  expect(screen.getByTestId('connecting-bar')).toBeOnTheScreen();
});
