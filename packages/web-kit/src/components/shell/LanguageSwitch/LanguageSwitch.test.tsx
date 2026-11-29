import { LOCALE_STORAGE_KEY } from '@ab/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LanguageSwitch } from './LanguageSwitch';
import { mockCall } from '@ab/testing/mock-call';

const session = vi.hoisted(() => ({ current: null as { access_token: string } | null }));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: session.current } }) } },
}));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  mockApi.reset('write');
  session.current = null;
});

const press = () =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(t.language.label) }));
const stubReload = () => {
  const reload = vi.fn();
  vi.stubGlobal('location', { reload });
  return reload;
};

describe('LanguageSwitch (no saved choice: Arabic UI)', () => {
  it('offers English by its own name, named «اللغة» for assistive tech', () => {
    render(<LanguageSwitch />);
    const button = screen.getByRole('button', { name: `${t.language.label} ${t.language.en}` });
    expect(button.querySelector('[lang="en"]')?.textContent).toBe(t.language.en);
  });

  it('signed out: saves English and reloads, no profile to write', async () => {
    const reload = stubReload();
    render(<LanguageSwitch />);
    press();
    await waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('signed in: writes the login’s language (PATCH /me/locale), then saves and reloads', async () => {
    session.current = { access_token: 'tok' };
    mockApi.onWrite(() => ({ locale: 'en' }));
    const reload = stubReload();
    render(<LanguageSwitch />);
    press();
    await waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/me/locale',
      body: { locale: 'en' },
    });
  });

  it('a profile write that failed keeps the language and says so', async () => {
    session.current = { access_token: 'tok' };
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    const reload = stubReload();
    render(<LanguageSwitch />);
    press();
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(reload).not.toHaveBeenCalled();
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
  });

  it('waits while the choice is written and keeps the language on the way', async () => {
    session.current = { access_token: 'tok' };
    mockApi.onWrite(() => new Promise(() => undefined));
    render(<LanguageSwitch />);
    press();
    const button = screen.getByRole('button', { name: new RegExp(t.language.label) });
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(true));
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();
  });

  it('the failure notice goes away on its own', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    session.current = { access_token: 'tok' };
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    render(<LanguageSwitch />);
    press();
    await screen.findByText(t.common.error);
    await act(async () => void (await vi.advanceTimersByTimeAsync(5000)));
    expect(screen.queryByText(t.common.error)).toBeNull();
    vi.useRealTimers();
  });
});
