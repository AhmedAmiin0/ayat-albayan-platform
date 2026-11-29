import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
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

describe('UserDetailDialog: delete', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(fakeApi()));
    mockApi.reset('write');
    onDone.mockReset();
  });

  it('deletes a user without history', async () => {
    mockApi.onWrite(() => undefined);
    open();
    fireEvent.click(await button(t.users.actions.delete));
    fireEvent.click(screen.getByRole('button', { name: t.users.delete.confirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'DELETE',
        path: '/users/u1',
        body: undefined,
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.users.toast.deleted));
  });

  it('a user with history: lists the tables and offers «تعطيل بدلًا من الحذف»', async () => {
    const references = [
      { table: 'payments', column: 'created_by', count: 4 },
      { table: 'brand_new_table', column: 'x', count: 2 },
    ];
    mockApi.onWrite(async ({ method }) => {
      if (method === 'DELETE')
        throw new ApiError(409, {
          code: 'users_has_history',
          message: 'users_has_history',
          references,
          hint: 'disable_instead',
        });
      return DETAIL;
    });
    open();
    fireEvent.click(await button(t.users.actions.delete));
    fireEvent.click(screen.getByRole('button', { name: t.users.delete.confirm }));
    expect(await screen.findByText(t.users.tables.payments)).toBeTruthy();
    expect(screen.getByText('brand_new_table')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.users.delete.confirm })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.users.delete.disableInstead }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/users/u1/disable',
        body: {},
      }),
    );
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.users.toast.disabled));
  });

  it('a delete refused for another reason shows its message', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(409, { code: 'last_admin', message: 'last_admin' })),
    );
    open();
    fireEvent.click(await button(t.users.actions.delete));
    fireEvent.click(screen.getByRole('button', { name: t.users.delete.confirm }));
    expect(await screen.findByText(t.users.errors.last_admin)).toBeTruthy();
  });
});
