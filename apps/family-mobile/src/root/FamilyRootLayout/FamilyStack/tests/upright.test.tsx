import { render } from '@testing-library/react-native';
import type { PageOptions } from '@ab/testing/expo-stack';
import { FamilyStack } from '@/root/FamilyRootLayout/FamilyStack';

jest.mock('expo-router', () => jest.requireActual('@ab/testing/expo-stack').recordedStack());
jest.mock('@/root/FamilyRootLayout/FamilyStack/use-family-stack', () => ({
  useFamilyStack: () => ({ signedIn: true, ready: true }),
}));
jest.mock('@ab/mobile-kit', () => {
  const bare = ({ children }: { children?: unknown }) => children ?? null;
  const kit = jest.requireActual('@ab/mobile-kit');
  return { ...kit, RootFrame: bare, BiometricGate: bare, UpdateBar: bare };
});

const boot = { settled: true, fontsLoaded: true };

const { pages } = jest.requireMock<{ pages: Record<string, PageOptions> }>('expo-router');

test('every page of the app stays upright, the lesson room too', async () => {
  await render(<FamilyStack gate="guardian" boot={boot} />);
  const turning = Object.entries(pages).filter(([, p]) => p.orientation !== 'portrait_up');
  expect(turning).toEqual([]);
  expect(Object.keys(pages)).toEqual(expect.arrayContaining(['(tabs)', 'login', 'room/[id]']));
});
