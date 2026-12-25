import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { palette, shape, type } from '../../../../theme';
import { ChoiceRow } from '..';

const row = () => screen.getByRole('radio');
const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, unknown>;
const dot = () => screen.queryByTestId('choice-dot', { includeHiddenElements: true });

async function setup(props: Partial<Parameters<typeof ChoiceRow>[0]> = {}) {
  const onPress = jest.fn();
  await render(<ChoiceRow title="هدى سمير" selected={false} onPress={onPress} {...props} />);
  return onPress;
}

test('one named radio: its title, tag and second line are its spoken name', async () => {
  await setup({ subtitle: '6 حلقات هذا الأسبوع', tag: 'المقترح' });
  expect(screen.getAllByRole('radio')).toHaveLength(1);
  expect(row().props.accessibilityLabel).toBe('هدى سمير، المقترح، 6 حلقات هذا الأسبوع');
  expect(row()).toHaveTextContent(/هدى سمير.*المقترح.*6 حلقات هذا الأسبوع/);
});

test('a title alone speaks the title alone', async () => {
  await setup();
  expect(row().props.accessibilityLabel).toBe('هدى سمير');
});

test('a press reports the choice; a chosen row still answers the press', async () => {
  const onPress = await setup({ selected: true });
  await fireEvent.press(row());
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('chosen is spoken and drawn: the filled dot, the accent edge and its wash', async () => {
  await setup({ selected: true });
  expect(row().props.accessibilityState).toEqual({ checked: true, disabled: false });
  expect(dot()).not.toBeNull();
  expect(flat(row().props.style)).toMatchObject({
    borderColor: palette.light.lapis,
    borderWidth: shape.stroke.bold,
    backgroundColor: palette.light.lapisWash,
  });
});

test('not chosen: no dot, a visible edge on a raised row of the same size', async () => {
  await setup();
  expect(row().props.accessibilityState).toEqual({ checked: false, disabled: false });
  expect(dot()).toBeNull();
  expect(flat(row().props.style)).toMatchObject({
    borderColor: palette.light.ruleInput,
    borderWidth: shape.stroke.bold,
    backgroundColor: palette.light.raised,
  });
});

test('disabled: spoken, dimmed, and a press does nothing', async () => {
  const onPress = await setup({ disabled: true });
  await fireEvent.press(screen.getByRole('radio', { disabled: true }));
  expect(onPress).not.toHaveBeenCalled();
  expect(Number(flat(row().props.style).opacity)).toBeLessThan(1);
});

test('at least 44 pt high, and a logical row that mirrors in RTL', async () => {
  await setup({ leading: <Text>ه</Text> });
  expect(Number(flat(row().props.style).minHeight)).toBeGreaterThanOrEqual(shape.control.touch);
  expect(flat(row().props.style).flexDirection).toBe('row');
  expect(JSON.stringify(row().props.style)).not.toMatch(/left|right/i);
  expect(screen.getByText('ه', { includeHiddenElements: true })).toBeTruthy();
});

test('every line keeps room for Arabic marks above and below its letters', async () => {
  await setup({ subtitle: 'درّست سارة من قبل', tag: 'المقترح' });
  const line = (text: string) => flat(screen.getByText(text).props.style).lineHeight;
  expect(line('هدى سمير')).toBe(type.lineHeight(type.size.body));
  expect(line('درّست سارة من قبل')).toBe(type.lineHeight(type.size.sm));
  expect(line('المقترح')).toBe(type.lineHeight(type.size.xs));
});
