import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CreateUserDialog } from './CreateUserDialog';
import { dialog, F, field, fillBasics, submit } from './create-user-dialog-kit';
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

describe('CreateUserDialog: credentials, roles, errors, prefill', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(fakeApi()));
    mockApi.reset('write');
  });

  it('a typed password is sent and not shown back', async () => {
    mockApi.onWrite(() => ({ user: DETAIL, credential: null }));
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    fillBasics();
    fireEvent.click(within(dialog()).getByRole('radio', { name: t.users.credential.set }));
    fireEvent.change(field(t.users.credential.password), { target: { value: 'Typed-pass-1' } });
    submit();
    expect(await screen.findByText(t.users.result.setDone)).toBeTruthy();
    expect(
      mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
    ).toMatchObject({ credential: 'set', password: 'Typed-pass-1' });
  });

  it('only offers custom roles of the base role, disabling those the actor cannot grant', async () => {
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    const select = await within(dialog()).findByLabelText(F.customRole);
    const names = within(select)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(names).toEqual([F.defaultRole, 'محاسب', F.notAssignable.replace('{name}', 'سري')]);
    const secret = within(select).getByRole('option', { name: /سري/ });
    expect(secret).toHaveProperty('disabled', true);
  });

  it('a teacher can be created new, with its own names', async () => {
    mockApi.onWrite(() => ({ user: DETAIL, credential: null }));
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    fillBasics();
    fireEvent.change(within(dialog()).getByLabelText(F.role), { target: { value: 'teacher' } });
    fireEvent.click(within(dialog()).getByRole('radio', { name: t.users.link.newTeacher }));
    fireEvent.change(field(t.users.newTeacher.nameAr), { target: { value: 'أبرار' } });
    submit();
    await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
    const body = mockApi
      .writes()
      .map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2];
    expect(body).toMatchObject({
      role: 'teacher',
      new_teacher: { display_name_ar: 'أبرار', gender: 'female' },
    });
    expect(body).not.toHaveProperty('linked_id');
  });

  it('maps API errors to messages', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(409, { code: 'email_taken', message: 'email_taken' })),
    );
    renderWithClient(<CreateUserDialog onClose={() => undefined} />);
    fillBasics();
    submit();
    expect(await screen.findByText(t.users.errors.email_taken)).toBeTruthy();
  });

  it('prefill links the student and fixes the role', async () => {
    mockApi.onWrite(() => ({
      user: DETAIL,
      credential: { kind: 'link', value: 'https://x.test/invite' },
    }));
    const linked = CANDIDATES[0];
    if (!linked) throw new Error('fixture');
    renderWithClient(
      <CreateUserDialog onClose={() => undefined} prefill={{ role: 'student', linked }} />,
    );
    expect(field(F.fullName)).toHaveProperty('value', 'يوسف علي');
    expect(within(dialog()).queryByRole('button', { name: t.users.link.change })).toBeNull();
    expect(within(dialog()).getByLabelText(F.role)).toHaveProperty('disabled', true);
    fireEvent.change(field(F.email), { target: { value: 'y@ab.co' } });
    fireEvent.click(within(dialog()).getByRole('radio', { name: t.users.credential.link }));
    submit();
    expect(await screen.findByText(t.users.result.link)).toBeTruthy();
    expect(
      mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
    ).toMatchObject({ role: 'student', linked_id: linked.id, credential: 'link' });
  });
});
