import { counted } from '@ab/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CancelPackageDialog } from '@/features/finance/subscriptions/cancel/CancelPackageDialog';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('read'));
const words = t.subscriptions.cancel;

function renderDialog(cancel: () => Promise<number>, check: object = { block: null }) {
  mockApi.onRead(() => ({ subscriptionId: 'sub-1', lessons: 8, ...check }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CancelPackageDialog
        subscriptionId="sub-1"
        label="a package"
        cancel={cancel}
        onClose={vi.fn()}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

async function confirm() {
  const button = screen.getByRole<HTMLButtonElement>('button', { name: words.confirm });
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
}

it('shows a reason over the limit under its field and sends nothing', async () => {
  const cancel = vi.fn(() => Promise.resolve(0));
  renderDialog(cancel);
  const reason = screen.getByLabelText(words.reason);
  fireEvent.change(reason, { target: { value: 'x'.repeat(501) } });
  await confirm();
  await waitFor(() => expect(reason.getAttribute('aria-invalid')).toBe('true'));
  expect(screen.getByText(t.common.invalidValue)).toBeTruthy();
  expect(cancel).not.toHaveBeenCalled();
});

it('shows a refusal on the form line', async () => {
  renderDialog(() => Promise.reject(new ApiError(409, { code: 'already_cancelled' })));
  await confirm();
  expect((await screen.findByRole('alert')).textContent).toBe(words.errors.already_cancelled);
});

it('a course another student shares: says who to take off first, before the confirm', async () => {
  const shared = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  renderDialog(vi.fn(), { block: 'course_unattributed', shared });
  expect((await screen.findByRole('alert')).textContent).toContain(shared.student);
  expect(screen.queryByText(counted(words.lessons, 8))).toBeNull();
  const button = screen.getByRole<HTMLButtonElement>('button', { name: words.confirm });
  expect(button.disabled).toBe(true);
});

it('a shared course whose student has no name: the plain reason, before the confirm', async () => {
  renderDialog(vi.fn(), {
    block: 'course_unattributed',
    shared: { student: '', startsAt: null },
  });
  const line = t.subscriptions.cancel.errors.course_unattributed;
  expect((await screen.findByRole('alert')).textContent).toBe(line);
});
