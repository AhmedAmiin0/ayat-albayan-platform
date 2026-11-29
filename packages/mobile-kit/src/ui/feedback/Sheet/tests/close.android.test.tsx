import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Sheet } from '../Sheet.android';

const L = t.mobileRoom.leaveAsk;

const frame = (open: boolean) => (
  <Sheet open={open} onClose={jest.fn()} testID="demo" label={L.title}>
    <Text>{L.body}</Text>
  </Sheet>
);

const slideOut = () => fireEvent(screen.getByTestId('compose-sheet'), 'hidden');

test('closed and never opened: nothing is mounted', async () => {
  await render(frame(false));
  expect(screen.queryByTestId('compose-sheet')).toBeNull();
  expect(screen.queryByText(L.body)).toBeNull();
});

test('opening after a closed start mounts the sheet with its rows', async () => {
  const view = await render(frame(false));
  await view.rerender(frame(true));
  expect(screen.getByTestId('demo')).toHaveTextContent(L.body);
});

test('closing slides out first: the sheet leaves only once the native hide settles', async () => {
  const view = await render(frame(true));
  await view.rerender(frame(false));
  expect(screen.getByText(L.body)).toBeTruthy();
  await slideOut();
  expect(screen.queryByTestId('compose-sheet')).toBeNull();
});

test('reopened while it slides out: the sheet stays', async () => {
  const view = await render(frame(true));
  await view.rerender(frame(false));
  await view.rerender(frame(true));
  await slideOut();
  expect(screen.getByText(L.body)).toBeTruthy();
});

test('closed again after a reopen: the second slide-out removes it', async () => {
  const view = await render(frame(true));
  await view.rerender(frame(false));
  await view.rerender(frame(true));
  await view.rerender(frame(false));
  await slideOut();
  expect(screen.queryByTestId('compose-sheet')).toBeNull();
});

test('removed by its owner while it slides out: the late hide changes nothing', async () => {
  const view = await render(frame(true));
  await view.rerender(frame(false));
  const settle: () => void = screen.getByTestId('compose-sheet').props.onHidden;
  await view.unmount();
  expect(settle).not.toThrow();
});
