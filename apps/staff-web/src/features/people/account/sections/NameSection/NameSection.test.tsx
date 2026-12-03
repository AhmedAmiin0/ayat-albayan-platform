import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { PROFILE, renderWithClient, section } from '@/features/people/account/account-test-kit';
import { AccountPage } from '@/features/people/account/AccountPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => PROFILE);
  mockApi.reset('write');
});

const N = t.account.name;
async function nameSection() {
  renderWithClient(<AccountPage tab="profile" onTab={vi.fn()} />);
  await screen.findByRole('region', { name: N.title });
  return section(N.title);
}

describe('NameSection (R-ACC-02)', () => {
  it('«حفظ» waits for a change; a saved name says so in a toast and reloads the profile', async () => {
    const s = await nameSection();
    const save = s.getByRole('button', { name: t.account.save });
    expect(save.hasAttribute('disabled')).toBe(true);
    mockApi.onWrite(() => ({ ...PROFILE, full_name: 'سارة محمد' }));
    fireEvent.change(s.getByLabelText(N.label), { target: { value: ' سارة محمد ' } });
    fireEvent.click(save);
    expect(await screen.findByText(t.account.toast.name)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/me/profile',
      body: { full_name: 'سارة محمد' },
    });
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .filter(([p]) => p === '/me/profile').length,
    ).toBeGreaterThan(1);
  });

  it('a one-letter name is refused here, at the field', async () => {
    const s = await nameSection();
    fireEvent.change(s.getByLabelText(N.label), { target: { value: 'س' } });
    fireEvent.click(s.getByRole('button', { name: t.account.save }));
    await s.findByRole('alert');
    expect(s.getByText(t.account.errors.name_too_short)).toBeTruthy();
    expect(s.getByLabelText(N.label).getAttribute('aria-invalid')).toBe('true');
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('while saving the button says «جاري الحفظ…» and is disabled', async () => {
    const s = await nameSection();
    mockApi.onWrite(() => new Promise(() => undefined));
    fireEvent.change(s.getByLabelText(N.label), { target: { value: 'سارة محمد' } });
    fireEvent.click(s.getByRole('button', { name: t.account.save }));
    const busy = await s.findByRole('button', { name: t.account.saving });
    expect(busy.hasAttribute('disabled')).toBe(true);
  });

  it('a server issue no field shows stays on the form line and a later save still sends', async () => {
    const s = await nameSection();
    const issue = { path: 'nickname', message: 'x' };
    const body = { message: 'validation_failed', code: 'validation_failed', issues: [issue] };
    mockApi.onWrite(() => Promise.reject(new ApiError(400, body)));
    fireEvent.change(s.getByLabelText(N.label), { target: { value: 'سارة محمد' } });
    fireEvent.click(s.getByRole('button', { name: t.account.save }));
    expect((await s.findByRole('alert')).textContent).toBe(t.common.invalidValue);
    mockApi.onWrite(() => ({ ...PROFILE, full_name: 'سارة علي' }));
    fireEvent.change(s.getByLabelText(N.label), { target: { value: 'سارة علي' } });
    fireEvent.click(s.getByRole('button', { name: t.account.save }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
  });
});
