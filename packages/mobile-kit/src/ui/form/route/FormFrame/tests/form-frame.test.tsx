import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { LABELS, ProfileForm } from '../../tests/profile-form.testing';

const field = () => screen.getByLabelText(LABELS.field);
const save = () => screen.getByRole('button', { name: LABELS.button });

async function submitName(send: jest.Mock, name = 'Ali') {
  await render(<ProfileForm send={send} />);
  await fireEvent.changeText(field(), name);
  await fireEvent.press(save());
}

test('unchanged, the button is off; an edit turns it on', async () => {
  await render(<ProfileForm send={jest.fn()} />);
  expect(save()).toBeDisabled();
  await fireEvent.changeText(field(), 'Ali');
  expect(save()).toBeEnabled();
});

test('while the send is pending the button is busy, off and says so', async () => {
  await submitName(jest.fn(() => new Promise(() => undefined)));
  await waitFor(() => expect(save()).toBeDisabled());
  expect(save()).toBeBusy();
  expect(screen.getByText(LABELS.saving)).toBeTruthy();
});

test("a domain code shows the form's text on the form line", async () => {
  await submitName(jest.fn().mockRejectedValue(new ApiError(409, { code: 'phone_taken' })));
  expect(await screen.findByRole('alert')).toHaveTextContent(t.account.errors.phone_taken);
});

test('no answer shows the shared no-answer text', async () => {
  await submitName(jest.fn().mockRejectedValue(new TypeError('Network request failed')));
  expect(await screen.findByRole('alert')).toHaveTextContent(t.common.noAnswer);
});

test('a server issue on an unknown path shows on the form line and never locks the form', async () => {
  const body = { code: 'validation_failed', issues: [{ path: 'nickname', message: 'x' }] };
  const send = jest.fn().mockRejectedValueOnce(new ApiError(400, body));
  await submitName(send);
  expect(await screen.findByRole('alert')).toHaveTextContent(t.common.invalidValue);
  send.mockResolvedValue(undefined);
  await fireEvent.changeText(field(), 'Alia');
  expect(screen.queryByRole('alert')).toBeNull();
  await fireEvent.press(save());
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send).toHaveBeenLastCalledWith({ full_name: 'Alia' });
});
