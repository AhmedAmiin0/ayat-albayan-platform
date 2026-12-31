import { render } from '@testing-library/react-native';
import type { PageOptions } from '@ab/testing/expo-stack';
import { StaffStack } from '@/core/root/StaffRootLayout/StaffStack';

jest.mock('expo-router', () => jest.requireActual('@ab/testing/expo-stack').recordedStack());
jest.mock('@/inbox', () => ({
  StaffCalls: ({ children }: { children?: unknown }) => children,
}));
jest.mock('@/core/root/StaffRootLayout/StaffStack/use-staff-stack', () => ({
  useStaffStack: () => ({ signedIn: true, ready: true, interactive: false }),
}));
jest.mock('@ab/mobile-kit', () => {
  const bare = ({ children }: { children?: unknown }) => children ?? null;
  const kit = jest.requireActual('@ab/mobile-kit');
  return { ...kit, RootFrame: bare, BiometricGate: bare, UpdateBar: bare };
});

const { pages } = jest.requireMock<{ pages: Record<string, PageOptions> }>('expo-router');

test('every page of the app stays upright, the lesson room too', async () => {
  await render(<StaffStack gate="admin" settled fontsLoaded />);
  const turning = Object.entries(pages).filter(([, p]) => p.orientation !== 'portrait_up');
  expect(turning).toEqual([]);
  expect(Object.keys(pages)).toEqual(
    expect.arrayContaining([
      '(tabs)',
      'teacher',
      'sales',
      'assistant',
      'login',
      'room/[kind]/[id]',
    ]),
  );
});
