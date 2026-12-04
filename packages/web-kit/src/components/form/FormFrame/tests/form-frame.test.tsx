import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LABELS, ProfileForm } from '@ab/web-kit/lib/form/tests/profile-form.testing';

type Send = (body: { full_name?: string }) => Promise<unknown>;

const field = () => screen.getByLabelText(LABELS.field);
const save = () => screen.getByRole('button', { name: LABELS.save });

function submitName(send: Send, name = 'Ali') {
  render(<ProfileForm send={send} />);
  fireEvent.change(field(), { target: { value: name } });
  fireEvent.click(save());
}

it('keeps the button off while unchanged and turns it on after an edit', () => {
  render(<ProfileForm send={vi.fn<Send>()} />);
  expect(save().hasAttribute('disabled')).toBe(true);
  fireEvent.change(field(), { target: { value: 'Ali' } });
  expect(save().hasAttribute('disabled')).toBe(false);
});

it('says it is saving and stays off and busy while the send is pending', async () => {
  submitName(vi.fn<Send>(() => new Promise(() => undefined)));
  const busy = await screen.findByRole('button', { name: LABELS.saving });
  expect(busy.hasAttribute('disabled')).toBe(true);
  expect(busy.getAttribute('aria-busy')).toBe('true');
});

it("shows a domain code's own text on the form line", async () => {
  submitName(vi.fn<Send>().mockRejectedValue(new ApiError(409, { code: 'phone_taken' })));
  expect((await screen.findByRole('alert')).textContent).toBe(t.account.errors.phone_taken);
});

it('shows the shared no-answer text when the server does not answer', async () => {
  submitName(vi.fn<Send>().mockRejectedValue(new TypeError('Failed to fetch')));
  expect((await screen.findByRole('alert')).textContent).toBe(t.common.noAnswer);
});

it('shows an unknown server path on the form line and never locks the form', async () => {
  const body = { code: 'validation_failed', issues: [{ path: 'nickname', message: 'x' }] };
  const send = vi.fn<Send>().mockRejectedValueOnce(new ApiError(400, body));
  submitName(send);
  expect((await screen.findByRole('alert')).textContent).toBe(t.common.invalidValue);
  send.mockResolvedValue(undefined);
  fireEvent.change(field(), { target: { value: 'Alia' } });
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(save());
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(send).toHaveBeenLastCalledWith({ full_name: 'Alia' });
});
