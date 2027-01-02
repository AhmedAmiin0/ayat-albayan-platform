import { onShowNewest, roomHeld } from '@ab/client-core';
import { AppText } from '@ab/mobile-kit';
import { router, Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { openAlert } from './hrefs';

// A tapped message or bell row, over the real navigator: what back shows after it.

const routes = {
  _layout: () => <Stack />,
  index: () => <AppText>home</AppText>,
  'chat/[id]': () => <AppText>chat</AppText>,
  'room/[id]': () => <AppText>room</AppText>,
  'room-chat/[id]': () => <AppText>room chat</AppText>,
};
const tapped = (studentId: string) => act(async () => openAlert({ screen: 'chat', studentId }));

test('the chat in front is not opened again over itself: back leaves it', async () => {
  const app = renderRouter(routes, { initialUrl: '/' });
  await app;
  await tapped('s1');
  await tapped('s1');
  expect(app.getPathname()).toBe('/chat/s1');
  await act(async () => router.back());
  expect(screen.getByText('home')).toBeTruthy();
});

test('a sibling’s chat gets its own screen: back returns to the first child’s', async () => {
  const app = renderRouter(routes, { initialUrl: '/' });
  await app;
  await tapped('s1');
  await tapped('s2');
  expect(app.getPathname()).toBe('/chat/s2');
  await act(async () => router.back());
  expect(app.getPathname()).toBe('/chat/s1');
});

test('the chat in front is asked for its newest message', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await tapped('s1');
  const go = jest.fn();
  const closed = onShowNewest({ audience: 'portal', studentId: 's1' }, go);
  await tapped('s1');
  expect(go).toHaveBeenCalledTimes(1);
  closed();
});

describe('while a lesson or meeting room is held', () => {
  beforeEach(() => roomHeld.setState({ held: true }));
  afterEach(() => roomHeld.setState({ held: false }));

  test('a message opens the room’s own chat sheet, once; back returns to the room', async () => {
    const app = renderRouter(routes, { initialUrl: '/room/l1' });
    await app;
    await tapped('s1');
    await tapped('s1');
    expect(app.getPathname()).toBe('/room-chat/s1');
    await act(async () => router.back());
    expect(app.getPathname()).toBe('/room/l1');
  });
});
