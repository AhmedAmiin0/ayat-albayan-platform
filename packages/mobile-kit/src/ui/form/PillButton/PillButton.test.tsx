import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { PillButton } from './PillButton';
import { glyphInk } from './pill-button.helpers';
import { useTheme } from '../../../theme';
import { renderHook } from '@testing-library/react-native';

const item = { value: 'sun', label: 'الأحد' };
const height = (role: 'checkbox' | 'tab') =>
  StyleSheet.flatten(screen.getByRole(role).props.style).minHeight;

test('a checkbox pill says checked, keeps the 44 pt target and hands its value back', async () => {
  const onPress = jest.fn();
  await render(<PillButton item={item} selected role="checkbox" tight={false} onPress={onPress} />);
  expect(screen.getByRole('checkbox', { name: 'الأحد' })).toBeChecked();
  expect(height('checkbox')).toBe(44);
  await fireEvent.press(screen.getByRole('checkbox'));
  expect(onPress).toHaveBeenCalledWith('sun');
});

test('a tab pill says selected, not checked, at the tab height', async () => {
  await render(<PillButton item={item} selected role="tab" tight={false} onPress={jest.fn()} />);
  expect(screen.getByRole('tab').props.accessibilityState).toEqual({ selected: true });
  expect(height('tab')).toBe(36);
});

test('a disabled pill is announced disabled and ignores a tap', async () => {
  const onPress = jest.fn();
  const off = { ...item, disabled: true };
  await render(<PillButton item={off} selected={false} role="radio" tight onPress={onPress} />);
  expect(screen.getByRole('radio')).toBeDisabled();
  await fireEvent.press(screen.getByRole('radio'));
  expect(onPress).not.toHaveBeenCalled();
});

test('a chosen pill’s glyph takes the chosen green, unless it says a state of its own', async () => {
  const { result } = await renderHook(() => useTheme().color);
  const color = result.current;
  const act = { ...item, tone: 'act', glyph: 'hollow' } as const;
  expect(glyphInk(color, act, true)).toBe(color.lapis);
  expect(glyphInk(color, { ...act, keepTone: true }, true)).toBe(glyphInk(color, act, false));
  expect(glyphInk(color, act, false)).not.toBe(color.lapis);
});
