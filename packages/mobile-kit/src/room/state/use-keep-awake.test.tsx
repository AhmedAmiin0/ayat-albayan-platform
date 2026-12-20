import { renderHook } from '@testing-library/react-native';
import { useKeepAwake } from './use-keep-awake';

const screen = { keepOn: jest.fn(), allowOff: jest.fn() };
const mount = (live: boolean) =>
  renderHook((on: boolean) => useKeepAwake({ screen, live: on }), { initialProps: live });

afterEach(() => jest.clearAllMocks());

test('keeps the screen on once the lesson is live', async () => {
  const view = await mount(false);
  expect(screen.keepOn).not.toHaveBeenCalled();
  await view.rerender(true);
  expect(screen.keepOn).toHaveBeenCalledTimes(1);
  expect(screen.allowOff).not.toHaveBeenCalled();
});

test('allows it off when the person leaves the live lesson', async () => {
  const view = await mount(true);
  await view.rerender(false);
  expect(screen.allowOff).toHaveBeenCalledTimes(1);
});

test('allows it off on unmount', async () => {
  const view = await mount(true);
  await view.unmount();
  expect(screen.allowOff).toHaveBeenCalledTimes(1);
});

test('never touches the screen when the lesson never went live', async () => {
  const view = await mount(false);
  await view.unmount();
  expect(screen.keepOn).not.toHaveBeenCalled();
  expect(screen.allowOff).not.toHaveBeenCalled();
});
