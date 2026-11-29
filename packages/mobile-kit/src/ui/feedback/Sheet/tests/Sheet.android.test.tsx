import { palette } from '@ab/catalog';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';
import * as RN from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { Sheet } from '../Sheet.android';
import type { SheetProps } from '../Sheet.types';

const L = t.mobileRoom.leaveAsk;
const scheme = jest.spyOn(RN, 'useColorScheme');
const still = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const PHONE = { width: 400, height: 800, scale: 2, fontScale: 1 };
const TABLET = { width: 900, height: 1200, scale: 2, fontScale: 1 };

const mockWindow = jest.fn(() => PHONE);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow(),
}));

beforeEach(() => {
  scheme.mockReturnValue('light');
  mockWindow.mockReturnValue(PHONE);
  still.mockResolvedValue(false);
});

function draw(extra: Partial<SheetProps> = {}) {
  return render(
    <Sheet open onClose={jest.fn()} testID="demo" label={L.title} {...extra}>
      <Text>{L.body}</Text>
    </Sheet>,
  );
}

const root = () => screen.getByTestId('demo');
const sheet = () => screen.getByTestId('compose-sheet');

test("the rows sit in a React Native host inside Material's sheet, so taps land", async () => {
  await draw({ title: L.title });
  const slot = root().parent;
  expect(slot?.props.matchContents).toBe(true);
  expect(slot?.parent).toBe(sheet());
  expect(root().props.accessibilityLabel).toBe(L.title);
  expect(screen.getByRole('header', { name: L.title })).toBeTruthy();
  expect(screen.getByText(L.body)).toBeTruthy();
});

test('the native host leaves the layout and takes no touch of its own', async () => {
  await draw();
  const host = sheet().parent;
  expect(host?.props.style).toEqual({ position: 'absolute', width: 400 });
  expect(host?.props.pointerEvents).toBe('none');
});

test('fit: opens at its full height, as wide as the window, padded by the tokens', async () => {
  await draw();
  expect(sheet().props.skipPartiallyExpanded).toBe(true);
  expect(root().props.style).toEqual({
    width: 400,
    maxHeight: 600,
    paddingTop: space[2],
    paddingBottom: space[6],
    paddingHorizontal: space[4],
    gap: space[3],
  });
});

test("a window wider than Material's 640 dp sheet: the rows stop at its width", async () => {
  mockWindow.mockReturnValue(TABLET);
  await draw();
  expect(sheet().parent?.props.style.width).toBe(640);
  expect(root().props.style.width).toBe(640);
});

test('large: half then full, the rows filling the sheet', async () => {
  await draw({ size: 'large' });
  expect(sheet().props.skipPartiallyExpanded).toBe(false);
  expect(root().parent?.props.matchContents).toBe(false);
  expect(root().props.style).toMatchObject({ flexGrow: 1, height: 0, gap: space[3] });
  expect(root().props.style.width).toBeUndefined();
});

test('Reduce Motion: a large sheet opens straight at full, no half step', async () => {
  still.mockResolvedValue(true);
  await draw({ size: 'large' });
  await waitFor(() => expect(sheet().props.skipPartiallyExpanded).toBe(true));
});

test('scroll: the body scrolls inside the bounded sheet', async () => {
  await draw({ scroll: true });
  expect(screen.getByTestId('demo-scroll').props.style).toEqual({ flexGrow: 0 });
  expect(screen.getByTestId('demo-scroll')).toHaveTextContent(L.body);
});

test('the surface and the scrim come from the theme tokens; page in the dark room', async () => {
  const light = await draw();
  expect(sheet().props.containerColor).toBe(palette.light.raised);
  expect(sheet().props.scrimColor).toBe(palette.light.scrim);
  await light.unmount();
  scheme.mockReturnValue('dark');
  await draw({ surface: 'page' });
  expect(sheet().props.containerColor).toBe(palette.dark.page);
});

test('a drag down, the scrim or back (onDismissRequest) calls onClose once', async () => {
  const onClose = jest.fn();
  await draw({ onClose });
  await fireEvent(sheet(), 'dismissRequest');
  expect(onClose).toHaveBeenCalledTimes(1);
});
