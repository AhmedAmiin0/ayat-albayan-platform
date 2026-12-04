import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';

type Send = (body: { current_password: string; new_password: string }) => Promise<unknown>;
const EMPTY = { current_password: '', new_password: '' };

function SecretForm({ send }: { send: Send }) {
  const form = useAppForm(routeForm({ route: accountRoutes.password, defaultValues: EMPTY, send }));
  return (
    <form.AppForm>
      <form.FormFrame submitLabel="save">
        <form.AppField name="current_password">
          {(f) => <f.TextField type="password" label="current" autoComplete="current-password" />}
        </form.AppField>
        <form.AppField name="new_password">
          {(f) => <f.TextField type="password" label="new" autoComplete="new-password" />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

it('a password field keeps the kit password input: an LTR island with its eye toggle', () => {
  render(<SecretForm send={vi.fn<Send>()} />);
  const input = screen.getByLabelText('current');
  expect(input.getAttribute('type')).toBe('password');
  expect(input.getAttribute('autocomplete')).toBe('current-password');
  expect(screen.getByLabelText('new').getAttribute('autocomplete')).toBe('new-password');
  expect(input.parentElement?.getAttribute('dir')).toBe('ltr');
  const eyes = screen.getAllByRole('button', { name: t.auth.showPassword });
  expect(eyes).toHaveLength(2);
  eyes.forEach((eye) => fireEvent.click(eye));
  expect(input.getAttribute('type')).toBe('text');
});

it('what is typed in a password field is what the form sends', async () => {
  const send = vi.fn<Send>().mockResolvedValue(undefined);
  render(<SecretForm send={send} />);
  fireEvent.change(screen.getByLabelText('current'), { target: { value: 'old-pass' } });
  fireEvent.change(screen.getByLabelText('new'), { target: { value: 'new-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'save' }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(send).toHaveBeenCalledWith({ current_password: 'old-pass', new_password: 'new-pass-1' });
});
