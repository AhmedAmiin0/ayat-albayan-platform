import { fireEvent, render, screen } from '@testing-library/react-native';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import type { ComponentProps } from 'react';
import { BackHandler, Text } from 'react-native';
import { t } from '@ab/mobile-kit';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';
import { trackBackPress } from '@/test/nav/back-press';

type Navigation = NonNullable<ComponentProps<typeof NavigationContext.Provider>['value']>;

const covered = {
  isFocused: () => false,
  addListener: () => () => undefined,
} as unknown as Navigation;

const onBack = jest.fn();
/** The app's own handler, older than the page: it leaves. */
const appBack = jest.fn(() => true);
let pressBack: () => void = () => undefined;

beforeEach(() => {
  jest.clearAllMocks();
  pressBack = trackBackPress();
  BackHandler.addEventListener('hardwareBackPress', appBack);
});
afterEach(() => jest.restoreAllMocks());

const page = (busy: boolean) => (
  <RefreshPage
    title="My papers"
    onBack={onBack}
    busy={busy}
    refreshing={false}
    onRefresh={jest.fn()}
  >
    <Text>body</Text>
  </RefreshPage>
);
const pressArrow = () => fireEvent.press(screen.getByRole('button', { name: t.common.back }));

test('while something is sent neither the arrow nor Android’s back leaves; then both do', async () => {
  const { rerender } = await render(page(true));
  await pressArrow();
  pressBack();
  expect(onBack).not.toHaveBeenCalled();
  expect(appBack).not.toHaveBeenCalled();
  await rerender(page(false));
  await pressArrow();
  pressBack();
  expect(onBack).toHaveBeenCalledTimes(1);
  expect(appBack).toHaveBeenCalledTimes(1);
});

test('under another screen the page holds nothing: Android’s back is that screen’s', async () => {
  await render(<NavigationContext value={covered}>{page(true)}</NavigationContext>);
  pressBack();
  expect(appBack).toHaveBeenCalledTimes(1);
});
