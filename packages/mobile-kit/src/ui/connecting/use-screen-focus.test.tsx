import { act, renderHook } from '@testing-library/react-native';
import { NavigationContext } from 'expo-router/build/react-navigation/core/NavigationContext';
import type { ComponentProps, ReactNode } from 'react';
import { useFocusCheck, useScreenCovered } from './use-screen-focus';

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

/** A navigator that puts another screen above this one, or takes it away. */
function aNavigator(focused = true) {
  const heard = new Set<() => void>();
  const at = { focused };
  const navigation = {
    isFocused: () => at.focused,
    addListener: (_type: string, listener: () => void) => {
      heard.add(listener);
      return () => heard.delete(listener);
    },
  } as unknown as Navigation;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NavigationContext value={navigation}>{children}</NavigationContext>
  );
  const move = (next: boolean) =>
    act(async () => {
      at.focused = next;
      heard.forEach((listener) => listener());
    });
  return { wrapper, move };
}

test('covered: from the first screen above this one, and still once it is gone', async () => {
  const { wrapper, move } = aNavigator();
  const { result } = await renderHook(() => useScreenCovered(), { wrapper });
  expect(result.current).toBe(false);
  await move(false);
  expect(result.current).toBe(true);
  await move(true);
  expect(result.current).toBe(true);
});

test('covered: a screen that opened beneath another is, one outside a navigator never', async () => {
  const { wrapper, move } = aNavigator(false);
  const beneath = await renderHook(() => useScreenCovered(), { wrapper });
  expect(beneath.result.current).toBe(true);
  await move(true);
  expect(beneath.result.current).toBe(true);
  expect((await renderHook(() => useScreenCovered())).result.current).toBe(false);
});
