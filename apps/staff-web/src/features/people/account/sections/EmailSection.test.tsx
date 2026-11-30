import { pathKey } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  domainError,
  PROFILE,
  renderWithClient,
  section,
} from '@/features/people/account/account-test-kit';
import { AccountPage } from '@/features/people/account/AccountPage';
import { PROFILE_KEY } from '@/features/people/account';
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

const M = t.account.email;
async function emailSection() {
  const r = renderWithClient(<AccountPage tab="profile" onTab={vi.fn()} />);
  await screen.findByRole('region', { name: M.title });
  const s = section(M.title);
  const type = (email: string, password: string) => {
    fireEvent.change(s.getByLabelText(M.label), { target: { value: email } });
    fireEvent.change(s.getByLabelText(t.account.currentPassword), { target: { value: password } });
    fireEvent.click(s.getByRole('button', { name: t.account.save }));
  };
  return { s, type, invalidate: r.invalidate };
}

describe('EmailSection (R-ACC-03)', () => {
  it('shows the current email as an LTR island; the new one is an LTR input', async () => {
    const { s } = await emailSection();
    const [before = ''] = M.current.split('{email}');
    expect(s.getByText(PROFILE.email ?? '').tagName).toBe('BDI');
    expect(s.getByText(PROFILE.email ?? '').parentElement?.textContent?.startsWith(before)).toBe(
      true,
    );
    expect(s.getByLabelText(M.label).getAttribute('dir')).toBe('ltr');
  });

  it('a change is sent lower-cased with the password; toast; profile and /auth/me reload', async () => {
    const { s, type, invalidate } = await emailSection();
    mockApi.onWrite(() => ({ ...PROFILE, email: 'new@ab.co' }));
    type(' New@AB.co ', 'secret-1');
    expect(await screen.findByText(t.account.toast.email)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: '/me/email',
      body: { email: 'new@ab.co', current_password: 'secret-1' },
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: PROFILE_KEY });
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: pathKey('/auth/me') }),
    );
    expect(s.getByLabelText<HTMLInputElement>(M.label).value).toBe('');
  });

  it('409 email_taken shows at the email', async () => {
    const { s, type } = await emailSection();
    mockApi.onWrite(() => Promise.reject(domainError(409, 'email_taken')));
    type('taken@ab.co', 'secret-1');
    expect(await s.findByText(t.account.errors.email_taken)).toBeTruthy();
    expect(s.getByLabelText(M.label).getAttribute('aria-invalid')).toBe('true');
  });

  it('400 wrong_password shows at the current password', async () => {
    const { s, type } = await emailSection();
    mockApi.onWrite(() => Promise.reject(domainError(400, 'wrong_password')));
    type('new@ab.co', 'nope');
    expect(await s.findByText(t.account.errors.wrong_password)).toBeTruthy();
  });
});
