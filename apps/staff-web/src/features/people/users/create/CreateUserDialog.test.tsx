import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { CreateUserDialog } from './CreateUserDialog';
import { dialog, F, fillBasics, submit } from './create-user-dialog-kit';
import {
  CANDIDATES,
  DETAIL,
  fakeApi,
  renderWithClient,
} from '@/features/people/users/users-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('CreateUserDialog', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(fakeApi()));
    mockApi.reset('write');
  });

  it('checks the fields before any request', async () => {
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    submit();
    expect(await screen.findByText(t.users.validation.email)).toBeTruthy();
    expect(screen.getByText(t.users.validation.name)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('a student login needs a linked record', async () => {
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    fillBasics();
    fireEvent.change(within(dialog()).getByLabelText(F.role), { target: { value: 'student' } });
    submit();
    expect(await screen.findByText(t.users.validation.linkRequired)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('finds a student by code, links it and sends linked_id', async () => {
    mockApi.onWrite(() => ({
      user: DETAIL,
      credential: { kind: 'password', value: 'Gen-Pass-123' },
    }));
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    fillBasics();
    fireEvent.change(within(dialog()).getByLabelText(F.role), { target: { value: 'student' } });
    fireEvent.change(await screen.findByPlaceholderText(t.users.link.placeholder), {
      target: { value: 'AB-0007' },
    });
    await waitFor(() => expect(screen.queryByRole('button', { name: /AB-0008/ })).toBeNull());
    fireEvent.click(await screen.findByRole('button', { name: /AB-0007/ }));
    submit();
    await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
    expect(
      mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0],
    ).toEqual([
      'POST',
      '/users',
      expect.objectContaining({
        role: 'student',
        linked_id: CANDIDATES[0]?.id,
        email: 'new@ab.co',
      }),
    ]);
  });

  it('shows the generated password once, then it is gone after closing', async () => {
    mockApi.onWrite(() => ({
      user: DETAIL,
      credential: { kind: 'password', value: 'Gen-Pass-123' },
    }));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    let open = true;
    const view = renderWithClient(<CreateUserDialog onClose={() => (open = false)} />);
    fillBasics();
    submit();
    expect(await screen.findByTestId('issued-credential')).toHaveProperty(
      'textContent',
      'Gen-Pass-123',
    );
    expect(screen.getByText(t.users.result.once)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.users.result.copy }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Gen-Pass-123'));
    expect(await screen.findByRole('button', { name: t.users.result.copied })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.users.result.close }));
    expect(open).toBe(false);
    view.unmount();
    expect(document.body.textContent).not.toContain('Gen-Pass-123');
    expect(
      JSON.stringify(
        view.client
          .getQueryCache()
          .getAll()
          .map((q) => q.state.data),
      ),
    ).not.toContain('Gen-Pass-123');
  });
});
