import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { palette, type } from '../../../../../theme';
import { GrowingField } from '../GrowingField';
import type { GrowingFieldHandle } from '../GrowingField.types';

const label = t.crm.inbox.composer.placeholder;
const box = () => screen.getByLabelText(label);
const base = { label, maxHeight: 278, onChangeText: () => undefined };

test('the @expo/ui field, multiline, named by its label with the placeholder in ink-3', async () => {
  await render(<GrowingField {...base} value="" />);
  expect(box()).toHaveProp('expoUi', true);
  expect(box()).toHaveProp('multiline', true);
  expect(box()).toHaveProp('placeholder', label);
  expect(box()).toHaveProp('placeholderTextColor', palette.light.ink3);
  expect(box().props.modifiers).toContainEqual({
    $type: 'semantics',
    params: { contentDescription: label },
  });
});

test('it grows with no line cap up to the tallest box, then scrolls with no indicator', async () => {
  await render(<GrowingField {...base} value="" />);
  const mods = box().props.modifiers;
  const lines = Math.floor((278 - 18) / type.lineHeight(type.size.base));
  expect(mods).toContainEqual({ $type: 'lineLimit', params: { min: 1, max: lines } });
  expect(mods).toContainEqual({ $type: 'scrollIndicators', params: 'hidden' });
});

test('typing reports the text; text set from code (prefill, insert, clear) replaces it', async () => {
  const onChangeText = jest.fn();
  const view = await render(<GrowingField {...base} value="" onChangeText={onChangeText} />);
  await fireEvent.changeText(box(), 'السلام');
  expect(onChangeText).toHaveBeenCalledWith('السلام');
  await act(() => view.rerender(<GrowingField {...base} value="نص التصحيح" />));
  expect(box()).toHaveDisplayValue('نص التصحيح');
  await act(() => view.rerender(<GrowingField {...base} value="" />));
  expect(box()).toHaveDisplayValue('');
});

test('the caret reaches the caller as a plain span (an emoji goes in there)', async () => {
  const onSelectionChange = jest.fn();
  await render(<GrowingField {...base} value="ab" onSelectionChange={onSelectionChange} />);
  await fireEvent(box(), 'selectionChange', { start: 1, end: 1 });
  expect(onSelectionChange).toHaveBeenCalledWith({ start: 1, end: 1 });
});

test('focus and blur reach the caller; the handle focuses the box', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  const handle = createRef<GrowingFieldHandle>();
  await render(<GrowingField {...base} value="" {...{ onFocus, onBlur }} fieldRef={handle} />);
  await fireEvent(box(), 'focus');
  await fireEvent(box(), 'blur');
  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(typeof handle.current?.focus).toBe('function');
  expect(() => handle.current?.blur()).not.toThrow();
});

test('the native field sits in the kit host: the app direction and theme, sized to the text', async () => {
  await render(<GrowingField {...base} value="سلام" maxLength={4096} />);
  expect(box()).toHaveProp('maxLength', 4096);
  const host = box().parent;
  expect(host).toHaveProp('layoutDirection', 'rightToLeft');
  expect(host).toHaveProp('colorScheme', 'light');
  expect(host).toHaveProp('matchContents', { vertical: true });
});

test('the large size (the full-screen editor) uses the larger text', async () => {
  await render(<GrowingField {...base} value="" size="lg" />);
  expect(box().props.textStyle).toMatchObject({ fontSize: type.size.lg });
});
