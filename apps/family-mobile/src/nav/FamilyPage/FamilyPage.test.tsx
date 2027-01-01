import { act, render, screen } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/js-tabs';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppText } from '@ab/mobile-kit';
import { FamilyPage } from './FamilyPage';
import { showSwitched } from '@/nav/switch-store';

// The switch note floats over the page so there is no layout shift.

test('the switch note floats at the bottom, outside the scrolling body', async () => {
  await render(
    <FamilyPage header={null} onRefresh={() => undefined}>
      <AppText>body</AppText>
    </FamilyPage>,
  );
  expect(screen.queryByTestId('switch-notice')).toBeNull();
  await act(() => showSwitched('تُعرض الآن صفحة سارة'));
  const note = screen.getByTestId('switch-notice');
  expect(StyleSheet.flatten(note.props.style)).toMatchObject({ position: 'absolute', start: 16 });
  expect(screen.getByText('تُعرض الآن صفحة سارة')).toBeTruthy();
});

const insets = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, bottom: 48, left: 0, right: 0 },
};
const page = (
  <FamilyPage header={null} onRefresh={() => undefined}>
    <AppText>body</AppText>
  </FamilyPage>
);
const endPad = () =>
  StyleSheet.flatten(screen.getByTestId('family-page-scroll').props.contentContainerStyle)
    .paddingBottom;

test('pushed over the tabs: the last control ends above the 3-button navigation bar', async () => {
  await render(<SafeAreaProvider initialMetrics={insets}>{page}</SafeAreaProvider>);
  expect(endPad()).toBe(24 + 48);
});

test('in a tab: the tab bar inset already clears it, so no second bottom inset', async () => {
  await render(
    <SafeAreaProvider initialMetrics={insets}>
      <BottomTabBarHeightContext value={110}>{page}</BottomTabBarHeightContext>
    </SafeAreaProvider>,
  );
  expect(endPad()).toBe(24);
});
