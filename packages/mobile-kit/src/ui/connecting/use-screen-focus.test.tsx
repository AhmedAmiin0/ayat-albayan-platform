import { renderHook } from '@testing-library/react-native';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import type { ComponentProps, ReactNode } from 'react';
import { useFocusCheck } from './use-screen-focus';

type Navigation = ComponentProps<typeof NavigationContext>['value'];

test('the check answers as it is asked, not as the screen was drawn, and after it left too', async () => {
  let focused = true;
  const navigation = { isFocused: () => focused } as unknown as Navigation;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NavigationContext value={navigation}>{children}</NavigationContext>
  );
  const { result, unmount } = await renderHook(() => useFocusCheck(), { wrapper });
  const inFront = result.current;
  expect(inFront()).toBe(true);
  focused = false;
  expect(inFront()).toBe(false);
  await unmount();
  expect(inFront()).toBe(false);
});

test('outside a navigator the screen counts as in front', async () => {
  const { result } = await renderHook(() => useFocusCheck());
  expect(result.current()).toBe(true);
});
