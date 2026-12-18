import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape } from '../../../../theme';
import { Harness, label } from './composer.testing';

const c = t.inbox.composer;

test('the text box sits full width on its own row; the tools row under it ends with the action', async () => {
  await render(<Harness />);
  const box = screen.getByTestId('composer-box');
  const [field, tools] = box.children;
  expect(within(box).getByLabelText(label)).toBeTruthy();
  expect(tools).toBe(screen.getByTestId('composer-tools'));
  expect(field).not.toBe(tools);
  const row = StyleSheet.flatten(screen.getByTestId('composer-tools').props.style);
  expect(row.flexDirection).toBe('row');
  expect(within(screen.getByTestId('composer-tools')).getByText('send')).toBeTruthy();
});

test('a recording takes the text row’s place; the tools row stays', async () => {
  await render(<Harness replace={<Text>recording</Text>} />);
  expect(screen.queryByLabelText(label)).toBeNull();
  expect(within(screen.getByTestId('composer-box')).getByText('recording')).toBeTruthy();
  expect(screen.getByTestId('composer-tools')).toBeTruthy();
});

test('one write mode shows no tab row; two or more are a named tablist', async () => {
  await render(<Harness />);
  expect(screen.queryByLabelText(c.kind)).toBeNull();
  const tabs = [
    { key: 'reply', label: 'رد', selected: true, onSelect: jest.fn() },
    { key: 'note', label: 'ملاحظة', selected: false, onSelect: jest.fn() },
  ];
  await render(<Harness tabs={tabs} />);
  expect(screen.getByLabelText(c.kind)).toHaveProp('accessibilityRole', 'tablist');
  expect(screen.getByRole('tab', { name: 'رد', selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: 'ملاحظة' }));
  expect(tabs[1]?.onSelect).toHaveBeenCalledTimes(1);
});

test('the hint sits in the head row beside the full-screen button', async () => {
  await render(<Harness hint={<Text>تبقّى 21 س للرد</Text>} />);
  const head = screen.getByTestId('composer-head');
  expect(within(head).getByText('تبقّى 21 س للرد')).toBeTruthy();
  expect(within(head).getByRole('button', { name: t.crm.inbox.composer.expand })).toBeTruthy();
});

test('«الكتابة بملء الشاشة» opens the same text larger; «تصغير» brings it back unchanged', async () => {
  await render(<Harness />);
  await fireEvent.changeText(screen.getByLabelText(label), 'السلام عليكم');
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.composer.expand }));
  const full = within(screen.getByTestId('full-editor'));
  expect(full.getByText('رد على أم يوسف')).toBeTruthy();
  expect(full.getByLabelText(label)).toHaveDisplayValue('السلام عليكم');
  await fireEvent.changeText(full.getByLabelText(label), 'السلام عليكم ورحمة الله');
  await fireEvent.press(full.getByRole('button', { name: t.crm.inbox.composer.collapse }));
  expect(screen.queryByTestId('full-editor')).toBeNull();
  expect(screen.getByLabelText(label)).toHaveDisplayValue('السلام عليكم ورحمة الله');
});

test('send from the full-screen editor sends the whole text, closes it and clears the box', async () => {
  const onSend = jest.fn();
  await render(<Harness onSend={onSend} />);
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.composer.expand }));
  const full = within(screen.getByTestId('full-editor'));
  const send = () => full.getByRole('button', { name: c.send });
  expect(send().props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.changeText(full.getByLabelText(label), 'سطر\nسطر آخر');
  await fireEvent.press(send());
  expect(onSend).toHaveBeenCalledWith('سطر\nسطر آخر');
  expect(screen.queryByTestId('full-editor')).toBeNull();
  expect(screen.getByLabelText(label)).toHaveDisplayValue('');
});

test('the full-screen and minimise buttons keep the 44pt target', async () => {
  await render(<Harness />);
  const touch = { width: shape.control.touch, height: shape.control.touch };
  expect(screen.getByRole('button', { name: t.crm.inbox.composer.expand })).toHaveStyle(touch);
  await fireEvent.press(screen.getByRole('button', { name: t.crm.inbox.composer.expand }));
  expect(screen.getByRole('button', { name: t.crm.inbox.composer.collapse })).toHaveStyle(touch);
});
