import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { ParamRedirect } from '@/core/nav/ParamRedirect';

const Target = () => <Text>new-home</Text>;
const routes = {
  'old/[id]': () => <ParamRedirect base="/new" param="id" />,
  'old-list': () => <ParamRedirect base="/new-list" />,
  'new/[id]': Target,
  'new-list': Target,
};

test('an old path with an id lands on the new path with the same id', async () => {
  const pending = renderRouter(routes, { initialUrl: '/old/s1' });
  await pending;
  expect(await screen.findByText('new-home')).toBeTruthy();
  expect(pending.getPathname()).toBe('/new/s1');
});

test('an old list path lands on the new list', async () => {
  const pending = renderRouter(routes, { initialUrl: '/old-list' });
  await pending;
  expect(await screen.findByText('new-home')).toBeTruthy();
  expect(pending.getPathname()).toBe('/new-list');
});
