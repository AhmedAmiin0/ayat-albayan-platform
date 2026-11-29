import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { palette, shape } from '../../../../theme';
import type { UpdatesPort } from '../../updates.port';
import { UpdateBar } from '../UpdateBar';

let change: (state: AppStateStatus) => void = () => undefined;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const source = (answer: 'ready' | 'none'): jest.Mocked<UpdatesPort> => ({
  fetchIfAvailable: jest.fn(async () => answer),
  reload: jest.fn(async () => undefined),
  running: jest.fn(() => ({ version: '1', buildNumber: '1', updateId: null, createdAt: null })),
});

async function mount(port: UpdatesPort) {
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    change = handler;
    return { remove: jest.fn() };
  });
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UpdateBar port={port} />
    </SafeAreaProvider>,
  );
}
const foreground = () => act(async () => change('active'));

afterEach(() => jest.restoreAllMocks());

test('hidden until an update is downloaded', async () => {
  await mount(source('none'));
  await foreground();
  expect(screen.queryByTestId('update-bar')).toBeNull();
});

test('after the download: the Arabic message and its restart action', async () => {
  await mount(source('ready'));
  await foreground();
  expect(screen.getByText('تحديث جاهز')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /إعادة التشغيل/ })).toBeOnTheScreen();
});

test('under the top inset on the margin colour, never over the screen', async () => {
  await mount(source('ready'));
  await foreground();
  expect(screen.getByTestId('update-bar-frame')).toHaveStyle({
    paddingTop: 47,
    backgroundColor: palette.light.margin,
  });
});

test('the action is at least 44 pt, and the card is a polite live region', async () => {
  await mount(source('ready'));
  await foreground();
  const button = screen.getByRole('button', { name: /إعادة التشغيل/ });
  expect(button).toHaveStyle({ minHeight: shape.control.comfort });
  expect(shape.control.comfort).toBeGreaterThanOrEqual(shape.control.touch);
  expect(screen.getByTestId('update-bar').props.accessibilityLiveRegion).toBe('polite');
});

test('it reloads only when the person taps the action', async () => {
  const port = source('ready');
  await mount(port);
  await foreground();
  expect(port.reload).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: /إعادة التشغيل/ }));
  expect(port.reload).toHaveBeenCalledTimes(1);
});
