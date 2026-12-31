import { t } from '@ab/mobile-kit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { pickedMethod } from './method-field.helpers';
import { MethodField } from './MethodField';

const names = t.enums.paymentMethod;

test('none is picked for her; a pick is told; the reason stands under the methods', async () => {
  const onChange = jest.fn();
  await render(<MethodField value={undefined} onChange={onChange} error={t.common.required} />);
  expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  expect(screen.getByText(t.common.required)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: names.cash }));
  expect(onChange).toHaveBeenCalledWith('cash');
});

test('the picked one is checked', async () => {
  await render(<MethodField value="wallet" onChange={jest.fn()} />);
  expect(screen.getByRole('radio', { name: names.wallet, checked: true })).toBeTruthy();
});

test('no method is never told as one', () => {
  const onChange = jest.fn();
  pickedMethod(onChange)('');
  expect(onChange).not.toHaveBeenCalled();
});
