import { palette } from '@ab/catalog';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as RN from 'react-native';
import { HoldMenuItem } from '../HoldMenuItem';
import type { HoldMenuIconProps } from '../HoldMenuItem.types';

const scheme = jest.spyOn(RN, 'useColorScheme');
beforeEach(() => scheme.mockReturnValue('light'));

const Glyph = ({ color }: HoldMenuIconProps) => <Text testID="glyph">{color}</Text>;

test('a 44 px button named by its label, the icon then the label', async () => {
  const onPress = jest.fn();
  await render(<HoldMenuItem label="رد" icon={Glyph} onPress={onPress} />);
  const row = screen.getByRole('button', { name: 'رد' });
  expect(row).toHaveStyle({ minHeight: 44, flexDirection: 'row' });
  expect(screen.getByTestId('glyph').props.children).toBe(palette.light.ink);
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('a spoken name that says more than the label wins', async () => {
  await render(<HoldMenuItem label="تنزيل" accessibilityLabel="تنزيل a.pdf" onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'تنزيل a.pdf' })).toBeTruthy();
});

test('danger: red label and icon, set apart by a rule above it', async () => {
  await render(<HoldMenuItem label="حذف" icon={Glyph} tone="danger" onPress={jest.fn()} />);
  expect(screen.getByText('حذف')).toHaveStyle({ color: palette.light.bad });
  expect(screen.getByTestId('glyph').props.children).toBe(palette.light.bad);
  expect(screen.getByRole('button')).toHaveStyle({ borderTopColor: palette.light.rule });
});

test('dark: the dark ink', async () => {
  scheme.mockReturnValue('dark');
  await render(<HoldMenuItem label="نسخ" onPress={jest.fn()} />);
  expect(screen.getByText('نسخ')).toHaveStyle({ color: palette.dark.ink });
});

test('disabled or busy: announced, muted and not pressable', async () => {
  const onPress = jest.fn();
  await render(<HoldMenuItem label="رد" disabled onPress={onPress} />);
  const row = screen.getByRole('button', { name: 'رد' });
  expect(row).toBeDisabled();
  await fireEvent.press(row);
  expect(onPress).not.toHaveBeenCalled();
  expect(screen.getByText('رد')).toHaveStyle({ color: palette.light.ink3 });
});

test('busy: announced as busy', async () => {
  await render(<HoldMenuItem label="إظهار" busy onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'إظهار' }).props.accessibilityState).toMatchObject({
    busy: true,
  });
});
