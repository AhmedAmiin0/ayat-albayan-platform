import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { LABELS, ProfileForm } from '../../tests/profile-form.testing';

const field = () => screen.getByLabelText(LABELS.field);
const save = () => screen.getByRole('button', { name: LABELS.button });

async function submitName(send: jest.Mock, name: string) {
  await render(<ProfileForm send={send} />);
  await fireEvent.changeText(field(), name);
  await fireEvent.press(save());
}

test("a one-letter name shows the form's text under the field as an alert, nothing sent", async () => {
  const send = jest.fn();
  await submitName(send, 'A');
  expect(await screen.findByRole('alert')).toHaveTextContent(t.account.errors.name_too_short);
  expect(send).not.toHaveBeenCalled();
});

test('the field announces its issue as its hint', async () => {
  await submitName(jest.fn(), 'A');
  await screen.findByRole('alert');
  expect(field().props.accessibilityHint).toBe(t.account.errors.name_too_short);
});

test('a valid name sends the trimmed body once', async () => {
  const send = jest.fn().mockResolvedValue(undefined);
  await submitName(send, '  Ali  ');
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(send).toHaveBeenCalledWith({ full_name: 'Ali' });
});

test('a server 400 issue shows under its field', async () => {
  const body = {
    message: 'validation_failed',
    code: 'validation_failed',
    issues: [{ path: 'full_name', message: 'name_too_long' }],
  };
  await submitName(jest.fn().mockRejectedValue(new ApiError(400, body)), 'Ali');
  expect(await screen.findByRole('alert')).toHaveTextContent(t.account.errors.name_too_long);
  expect(field().props.accessibilityHint).toBe(t.account.errors.name_too_long);
});

test('an edit clears the field error', async () => {
  await submitName(jest.fn(), 'A');
  await screen.findByRole('alert');
  await fireEvent.changeText(field(), 'Al');
  expect(screen.queryByRole('alert')).toBeNull();
});
