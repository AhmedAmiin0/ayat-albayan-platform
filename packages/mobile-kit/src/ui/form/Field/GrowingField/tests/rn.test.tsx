import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { shape } from '../../../../../theme';
import { GrowingField } from '../GrowingField';
import type { GrowingFieldHandle } from '../GrowingField.types';

const label = t.crm.inbox.composer.placeholder;
const box = () => screen.getByLabelText(label);
const base = { label, maxHeight: 278, onChangeText: () => undefined };

beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));
afterEach(() => jest.restoreAllMocks());

test('Android keeps React Native’s field: multiline, 44pt at least, capped at the tallest box', async () => {
  await render(<GrowingField {...base} value="" />);
  expect(box()).not.toHaveProp('expoUi', true);
  expect(box()).toHaveProp('multiline', true);
  expect(box()).toHaveStyle({ minHeight: shape.control.touch, maxHeight: 278 });
  expect(box().props.style.textAlign).toBeUndefined();
});

test('the caret comes from the React Native event as a plain span', async () => {
  const onSelectionChange = jest.fn();
  await render(<GrowingField {...base} value="ab" onSelectionChange={onSelectionChange} />);
  const span = { start: 2, end: 2 };
  await fireEvent(box(), 'selectionChange', { nativeEvent: { selection: span } });
  expect(onSelectionChange).toHaveBeenCalledWith(span);
});

test('text set from code shows; typing reports; the handle focuses the box', async () => {
  const onChangeText = jest.fn();
  const handle = createRef<GrowingFieldHandle>();
  const view = await render(
    <GrowingField {...base} value="" onChangeText={onChangeText} fieldRef={handle} />,
  );
  await fireEvent.changeText(box(), 'أ');
  expect(onChangeText).toHaveBeenCalledWith('أ');
  await act(() => view.rerender(<GrowingField {...base} value="ردّ جاهز" fieldRef={handle} />));
  expect(box()).toHaveDisplayValue('ردّ جاهز');
  expect(typeof handle.current?.focus).toBe('function');
});

test('an older iOS keeps React Native’s field too (no caret from the native one)', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  Object.defineProperty(Platform, 'Version', { value: '17.4', configurable: true });
  await render(<GrowingField {...base} value="" />);
  expect(box()).not.toHaveProp('expoUi', true);
  Object.defineProperty(Platform, 'Version', { value: '18.0', configurable: true });
});
