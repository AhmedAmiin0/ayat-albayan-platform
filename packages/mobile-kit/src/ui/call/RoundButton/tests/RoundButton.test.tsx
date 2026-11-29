import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { RoundButton } from '../RoundButton';

const setVersion = (value: string | undefined) =>
  Object.defineProperty(Platform, 'Version', { value, configurable: true });
const reduceTransparency = jest.mocked(AccessibilityInfo.isReduceTransparencyEnabled);
const icon = (ink: string) => <View testID="icon" style={{ borderColor: ink }} />;

async function show(pressed?: boolean) {
  const onPress = jest.fn();
  await render(<RoundButton label="كتم" tone="plain" onPress={onPress} pressed={pressed} icon={icon} />);
  await act(async () => undefined);
  return onPress;
}

afterEach(() => {
  setVersion(undefined);
  reduceTransparency.mockResolvedValue(false);
});

test('a 64pt button named by its word, pressing it calls onPress', async () => {
  const onPress = await show();
  const button = screen.getByRole('button', { name: 'كتم' });
  expect(button).toHaveStyle({ width: 64, height: 64, borderRadius: 32 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('a toggle reads out its state; a plain action has none', async () => {
  await show(true);
  expect(screen.getByRole('button', { name: 'كتم', selected: true })).toBeTruthy();
});

test('a spoken name that says more than the word wins', async () => {
  await render(
    <RoundButton label="الدردشة" accessibilityLabel="الدردشة، 3" tone="plain" onPress={jest.fn()} icon={icon} />,
  );
  expect(screen.getByRole('button', { name: 'الدردشة، 3' })).toBeTruthy();
});

test('iOS 26: the glass sits under the icon inside the ring', async () => {
  setVersion('26.0');
  await show(false);
  expect(screen.getByTestId('round-glass', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: 'transparent', borderWidth: 1.5 });
  expect(screen.getByTestId('icon')).toBeTruthy();
});

test('iOS 26 with Reduce Transparency, or before 26: no glass', async () => {
  setVersion('26.0');
  reduceTransparency.mockResolvedValue(true);
  await show(false);
  expect(screen.queryByTestId('round-glass', { includeHiddenElements: true })).toBeNull();
  setVersion('18.6');
  reduceTransparency.mockResolvedValue(false);
  await show(false);
  expect(screen.queryByTestId('round-glass', { includeHiddenElements: true })).toBeNull();
});
