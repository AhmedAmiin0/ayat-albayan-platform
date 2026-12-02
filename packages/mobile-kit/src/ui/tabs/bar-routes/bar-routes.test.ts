import { barRoutes } from './bar-routes';
import type { TabItem } from '../AppNativeTabs';

const tabs: TabItem[] = [
  { name: 'a', title: 'a', icon: 'today' },
  { name: 'b', title: 'b', icon: 'more' },
  { name: 'x', title: 'x', icon: 'inbox', under: 'b' },
];
const routes = ['a', 'b', 'x', 'stray'].map((name) => ({ key: `${name}-k`, name }));

test('only tabs without «under» are drawn, so the pill width counts them alone', () => {
  expect(barRoutes({ routes, index: 0, tabs }).routes.map((r) => r.name)).toEqual(['a', 'b']);
});

test('a route that lives under a tab lights that tab', () => {
  expect(barRoutes({ routes, index: 2, tabs }).index).toBe(1);
});

test('a drawn tab lights itself', () => {
  expect(barRoutes({ routes, index: 1, tabs }).index).toBe(1);
});

test('a route no tab names falls back to the first tab', () => {
  expect(barRoutes({ routes, index: 3, tabs }).index).toBe(0);
});
