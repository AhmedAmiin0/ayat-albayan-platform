import { focusManager } from '@tanstack/react-query';
import { act } from 'expo-router/testing-library';

// The router's testing library replaces expo-linking with a module whose listener never fires. This
// one hears a pressed link, so it takes the app's own way in: its native intent, then the router.

type OnUrl = (event: { url: string }) => void;
const listeners = new Set<OnUrl>();

/** Call before the app is rendered. */
export function catchLinks(): void {
  listeners.clear();
  const linking = jest.requireMock('expo-linking');
  jest.spyOn(linking, 'addEventListener').mockImplementation((...args: unknown[]) => {
    const listener = args[1] as OnUrl;
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });
}

/**
 * A link pressed in another app, or a call answered on the lock screen, with this one open. The
 * phone hands the address over first, and only then says that the app is in front.
 */
export async function pressLink(url: string): Promise<void> {
  await act(async () => focusManager.setFocused(false));
  await act(async () => listeners.forEach((listener) => listener({ url })));
  await act(async () => focusManager.setFocused(true));
}
