import { ApiError } from '@ab/client-core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LABELS, ProfileForm } from '@ab/web-kit/lib/form/tests/profile-form.testing';

type Send = (body: { full_name?: string }) => Promise<unknown>;

const field = () => screen.getByLabelText(LABELS.field);
const save = () => screen.getByRole('button', { name: LABELS.save });

function submitName(send: Send, name: string) {
  render(<ProfileForm send={send} />);
  fireEvent.change(field(), { target: { value: name } });
  fireEvent.click(save());
}

it("shows the form's text under a one-letter name and sends nothing", async () => {
  const send = vi.fn<Send>();
  submitName(send, 'A');
  expect((await screen.findByRole('alert')).textContent).toBe(t.account.errors.name_too_short);
  expect(field().getAttribute('aria-invalid')).toBe('true');
  const describedBy = field().getAttribute('aria-describedby') ?? '';
  expect(describedBy.split(' ')).toContain(screen.getByRole('alert').id);
  expect(send).not.toHaveBeenCalled();
});

it('sends the trimmed body once', async () => {
  const send = vi.fn<Send>().mockResolvedValue(undefined);
  submitName(send, '  Ali  ');
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(send).toHaveBeenCalledWith({ full_name: 'Ali' });
});

it('shows a server 400 issue under its field', async () => {
  const body = {
    message: 'validation_failed',
    code: 'validation_failed',
    issues: [{ path: 'full_name', message: 'name_too_long' }],
  };
  submitName(vi.fn<Send>().mockRejectedValue(new ApiError(400, body)), 'Ali');
  expect((await screen.findByRole('alert')).textContent).toBe(t.account.errors.name_too_long);
  expect(field().getAttribute('aria-invalid')).toBe('true');
});

it('clears the field error on an edit', async () => {
  submitName(vi.fn<Send>(), 'A');
  await screen.findByRole('alert');
  fireEvent.change(field(), { target: { value: 'Al' } });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(field().getAttribute('aria-invalid')).toBeNull();
});
