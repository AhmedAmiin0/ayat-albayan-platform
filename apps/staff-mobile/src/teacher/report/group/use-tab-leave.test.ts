import { act, renderHook } from '@testing-library/react-native';
import { useTabLeave } from './use-tab-leave';

type Blur = (event: { target?: string }) => void;
const mockTabs = {
  blur: undefined as Blur | undefined,
  state: { index: 0, routes: [] as { key: string; name: string }[] } as
    | { index: number; routes: { key: string; name: string }[] }
    | undefined,
  navigate: jest.fn(),
  isInTabs: true,
};
jest.mock('expo-router', () => ({
  useNavigation: () => ({
    getParent: () => (mockTabs.isInTabs ? mockParent : undefined),
  }),
}));
const mockParent = {
  getState: () => mockTabs.state,
  navigate: mockTabs.navigate,
  addListener: (_event: string, listener: Blur) => {
    mockTabs.blur = listener;
    return () => {
      mockTabs.blur = undefined;
    };
  },
};

const ROUTES = [
  { key: 'k-reports', name: 'reports' },
  { key: 'k-more', name: 'more' },
];
const draw = async (active = true) => {
  const onLeave = jest.fn();
  await renderHook(() => useTabLeave(active, onLeave));
  const blur = (target?: string) => act(async () => mockTabs.blur?.({ ...(target && { target }) }));
  return { onLeave, blur };
};

beforeEach(() => {
  mockTabs.navigate.mockClear();
  mockTabs.blur = undefined;
  mockTabs.isInTabs = true;
  mockTabs.state = { index: 1, routes: ROUTES };
});

test('another tab took over: says so, and comes back to the tab that was left', async () => {
  const { onLeave, blur } = await draw();
  await blur('k-reports');
  expect(onLeave).toHaveBeenCalledTimes(1);
  onLeave.mock.calls[0]?.[0].comeBack();
  expect(mockTabs.navigate).toHaveBeenCalledWith('reports');
});

test('a screen over the tabs is not a leave', async () => {
  mockTabs.state = { index: 0, routes: ROUTES };
  const { onLeave, blur } = await draw();
  await blur('k-reports');
  expect(onLeave).not.toHaveBeenCalled();
});

test.each([
  ['a tab that is not known', { index: 1, routes: ROUTES }],
  ['no state yet', undefined],
])('%s is not a leave', async (_when, state) => {
  mockTabs.state = state;
  const { onLeave, blur } = await draw();
  await blur('k-gone');
  await blur();
  expect(onLeave).not.toHaveBeenCalled();
});

test('«leave it» stops watching while the screen stays open', async () => {
  const { onLeave, blur } = await draw();
  await blur('k-reports');
  await act(async () => onLeave.mock.calls[0]?.[0].leaveIt());
  expect(mockTabs.blur).toBeUndefined();
});

test('nothing is watched when it is not active, or outside the tabs', async () => {
  await draw(false);
  expect(mockTabs.blur).toBeUndefined();
  mockTabs.isInTabs = false;
  await draw();
  expect(mockTabs.blur).toBeUndefined();
});
