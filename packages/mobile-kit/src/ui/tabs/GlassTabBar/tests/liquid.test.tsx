import { act, renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, Platform, Text } from 'react-native';
import { AppNativeTabs, type TabItem } from '../../AppNativeTabs';

// The bar on iOS 26: the system's Liquid Glass under the same tabs, pill and spoken names.
const TABS: TabItem[] = [
  { name: 'a', title: 'a', icon: 'today' },
  { name: 'b', title: 'b', icon: 'inbox', badge: '2' },
];
const stub = () => <Text>screen</Text>;
const app = { _layout: () => <AppNativeTabs tabs={TABS} />, a: stub, b: stub };
const setVersion = (value: string | undefined) =>
  Object.defineProperty(Platform, 'Version', { value, configurable: true });
const reduceTransparency = jest.mocked(AccessibilityInfo.isReduceTransparencyEnabled);

async function open() {
  await renderRouter(app, { initialUrl: '/a' });
  await act(async () => undefined);
}

afterEach(() => {
  setVersion(undefined);
  reduceTransparency.mockResolvedValue(false);
});

test('iOS 26: the glass fills the capsule in place of the drawn sheen; tabs stay as before', async () => {
  setVersion('26.0');
  await open();
  expect(screen.getByTestId('tab-glass', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByTestId('tab-sheen-fill', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId('glass-capsule')).toHaveStyle({ backgroundColor: 'transparent' });
  expect(screen.getByTestId('tab-pill')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'a', selected: true })).toBeTruthy();
  expect(screen.getAllByRole('button')).toHaveLength(2);
});

test('iOS 26 with Reduce Transparency: no glass, the opaque fill', async () => {
  setVersion('26.0');
  reduceTransparency.mockResolvedValue(true);
  await open();
  expect(screen.queryByTestId('tab-glass', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId('tab-sheen-fill', { includeHiddenElements: true })).toBeTruthy();
});

test('before iOS 26: the drawn sheen, no native host', async () => {
  setVersion('18.6');
  await open();
  expect(screen.queryByTestId('tab-glass', { includeHiddenElements: true })).toBeNull();
  expect(screen.getByTestId('tab-sheen-fill', { includeHiddenElements: true })).toBeTruthy();
});
