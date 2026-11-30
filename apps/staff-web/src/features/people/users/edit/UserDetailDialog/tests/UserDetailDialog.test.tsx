import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { UserDetailDialog } from '@/features/people/users/edit/UserDetailDialog/UserDetailDialog';
import { DETAIL, fakeApi, renderWithClient } from '@/features/people/users/users-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const onDone = vi.fn();
const open = (canWrite = true) =>
  renderWithClient(
    <UserDetailDialog userId="u1" canWrite={canWrite} onClose={() => undefined} onDone={onDone} />,
  );
const button = (name: string) => screen.findByRole('button', { name });

describe('UserDetailDialog', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(fakeApi()));
    mockApi.reset('write');
    onDone.mockReset();
  });

  it('saves only the fields that changed', async () => {
    mockApi.onWrite(() => DETAIL);
    open();
    fireEvent.change(await screen.findByLabelText(new RegExp(`^${t.users.form.fullName}`)), {
      target: { value: 'سارة محمد' },
    });
    fireEvent.click(await button(t.users.detail.save));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/users/u1',
        body: { full_name: 'سارة محمد' },
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.users.toast.saved));
  });

  it('without users.write: read only, no save and no actions', async () => {
    open(false);
    const name = await screen.findByLabelText(new RegExp(`^${t.users.form.fullName}`));
    expect(name).toHaveProperty('disabled', true);
    expect(screen.queryByRole('button', { name: t.users.detail.save })).toBeNull();
    for (const label of Object.values(t.users.actions))
      expect(screen.queryByRole('button', { name: label })).toBeNull();
    expect(screen.getByText(t.users.detail.readOnly)).toBeTruthy();
  });

  it('disables with an optional reason', async () => {
    mockApi.onWrite(() => DETAIL);
    open();
    fireEvent.click(await button(t.users.actions.disable));
    const dialog = screen.getByRole('dialog', { name: t.users.disable.title });
    fireEvent.change(within(dialog).getByLabelText(t.users.disable.reason), {
      target: { value: 'ترك العمل' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.users.disable.confirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/users/u1/disable',
        body: { reason: 'ترك العمل' },
      }),
    );
  });

  it('resets the password and shows the generated one once', async () => {
    mockApi.onWrite(() => ({
      user: DETAIL,
      credential: { kind: 'password', value: 'Reset-Pass-9' },
    }));
    open();
    fireEvent.click(await button(t.users.actions.resetPassword));
    fireEvent.click(screen.getByRole('button', { name: t.users.reset.confirm }));
    expect(await screen.findByTestId('issued-credential')).toHaveProperty(
      'textContent',
      'Reset-Pass-9',
    );
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/users/u1/reset-password',
      body: { credential: 'generate' },
    });
  });

  it('signs the user out everywhere', async () => {
    mockApi.onWrite(() => undefined);
    open();
    fireEvent.click(await button(t.users.actions.signOut));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/users/u1/sign-out',
        body: undefined,
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.users.toast.signedOut));
  });
});
