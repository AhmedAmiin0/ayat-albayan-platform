import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import type { PublicSettings } from '@ab/settings';
import type { ReactNode } from 'react';
import { setAudience } from '../../../auth/audience';
import { freshQueryClient, seedPublicConfig } from '../../../testing';
import type * as Hook from '../use-outdated-build';

// jest.shared.cjs keeps every other suite on the latest build; this one runs the real hook.
const { useOutdatedBuild } = jest.requireActual<typeof Hook>('../use-outdated-build');

const phone: { build: number | null; path: string } = { build: 12, path: '/' };
jest.mock('expo-router', () => ({ usePathname: () => phone.path }));
jest.mock('../store.registry', () => ({
  storePort: () => ({ build: () => phone.build, open: () => Promise.resolve() }),
}));

afterEach(() => {
  phone.build = 12;
  phone.path = '/';
  setAudience('staff');
});

async function outdated(settings: Partial<PublicSettings>): Promise<boolean> {
  const client = freshQueryClient();
  seedPublicConfig(client, settings);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = await renderHook(() => useOutdatedBuild(), { wrapper });
  return result.current;
}

test('a build below the minimum is outdated; the minimum build itself is not', async () => {
  expect(await outdated({ app_min_build_staff: 13 })).toBe(true);
  phone.build = 13;
  expect(await outdated({ app_min_build_staff: 13 })).toBe(false);
});

test('0, the default, turns the gate off', async () => {
  expect(await outdated({})).toBe(false);
});

test('each app reads its own minimum', async () => {
  setAudience('family');
  expect(await outdated({ app_min_build_staff: 13 })).toBe(false);
  expect(await outdated({ app_min_build_family: 13 })).toBe(true);
});

test('a build that cannot be read (development, iOS) is never blocked', async () => {
  phone.build = null;
  expect(await outdated({ app_min_build_staff: 13 })).toBe(false);
});

test.each(['/room/lesson/1', '/room-chat/s1', '/meeting/m1'])(
  'a running room (%s) is never covered',
  async (path) => {
    phone.path = path;
    expect(await outdated({ app_min_build_staff: 13 })).toBe(false);
  },
);

test('a staff page about a meeting is still covered', async () => {
  phone.path = '/teacher/more/meetings/1';
  expect(await outdated({ app_min_build_staff: 13 })).toBe(true);
});
