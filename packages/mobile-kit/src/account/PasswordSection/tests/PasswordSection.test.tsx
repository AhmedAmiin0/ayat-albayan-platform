import { ApiError } from '@ab/client-core';
import { DEFAULT_PASSWORD_MIN } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { changePassword } from '../../account-api';
import { PasswordSection } from '..';

jest.mock('../../account-api', () => ({ changePassword: jest.fn() }));

const sent = jest.mocked(changePassword);
const P = t.account.password;
const field = (label: string) => screen.getByLabelText(label);
const save = () => screen.getByRole('button', { name: `${t.account.save} — ${P.title}` });

async function type(current: string, next: string, confirm = next) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <PasswordSection />
    </QueryClientProvider>,
  );
  await fireEvent.changeText(field(t.account.currentPassword), current);
  await fireEvent.changeText(field(P.new), next);
  await fireEvent.changeText(field(P.confirm), confirm);
}

beforeEach(() => sent.mockReset());

test('an empty form cannot save', async () => {
  await type('', '');
  expect(save()).toBeDisabled();
});

test('the new password names the minimum length under it and as its hint', async () => {
  await type('', '');
  const hint = P.hint.replace('{n}', String(DEFAULT_PASSWORD_MIN));
  expect(screen.getByText(hint)).toBeTruthy();
  expect(field(P.new)).toHaveProp('accessibilityHint', hint);
});

test('each client issue shows under its field and nothing is sent', async () => {
  await type('', 'short', 'other');
  await fireEvent.press(save());
  expect(await screen.findByText(t.account.errors.password_required)).toBeTruthy();
  expect(screen.getByText(t.account.errors.password_too_short)).toBeTruthy();
  expect(screen.getByText(P.mismatch)).toBeTruthy();
  expect(sent).not.toHaveBeenCalled();
});

test('a blank new password reads the mobile text', async () => {
  await type('old-secret', '  ', '  ');
  await fireEvent.press(save());
  expect(await screen.findByText(t.account.mobile.newRequired)).toBeTruthy();
});

test('wrong_password shows under the current password', async () => {
  sent.mockRejectedValue(new ApiError(400, { code: 'wrong_password', message: 'wrong_password' }));
  await type('bad-secret', 'new-secret');
  await fireEvent.press(save());
  expect(await screen.findByText(t.account.errors.wrong_password)).toBeTruthy();
  const hint = t.account.errors.wrong_password;
  expect(field(t.account.currentPassword)).toHaveProp('accessibilityHint', hint);
});

test('a success sends the body, resets the three fields and shows the notice', async () => {
  sent.mockResolvedValue(undefined);
  await type('old-secret', 'new-secret');
  await fireEvent.press(save());
  expect(await screen.findByText(t.account.toast.password)).toBeTruthy();
  expect(sent.mock.calls[0]?.[0]).toEqual({
    current_password: 'old-secret',
    new_password: 'new-secret',
  });
  await waitFor(() => expect(field(P.new)).toHaveDisplayValue(''));
  expect(field(t.account.currentPassword)).toHaveDisplayValue('');
  expect(field(P.confirm)).toHaveDisplayValue('');
  expect(save()).toBeDisabled();
});
