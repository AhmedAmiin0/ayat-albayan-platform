import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { SALES, SALES_OPTION, T, VIEW, showTab } from './teacher-chat.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

const show = (view: typeof VIEW, permissions?: string[]) =>
  showTab({ api: mockApi, view, ...(permissions ? { permissions } : {}) });
const picker = () =>
  screen.getByRole<HTMLSelectElement>('combobox', { name: t.settings.teacherChatNumberId });
const radio = (name: string) => screen.findByRole<HTMLInputElement>('radio', { name });
const save = () => screen.findByRole<HTMLButtonElement>('button', { name: T.save });

afterEach(() => mockApi.reset());

describe('«التواصل» → «محادثات المعلمين» (docs/71 Part 2)', () => {
  it('shows the saved mode and number with its purpose; save waits for a change', async () => {
    show({ ...VIEW, mode: 'whatsapp' });
    expect((await radio(T.modes.whatsapp)).checked).toBe(true);
    expect([...picker().options].map((o) => o.textContent)).toEqual([T.usualNumber, SALES_OPTION]);
    expect((await save()).disabled).toBe(true);
  });

  it('in app mode the WhatsApp number is not asked for', async () => {
    show(VIEW);
    expect((await radio(T.modes.app)).checked).toBe(true);
    expect(screen.queryByRole('combobox', { name: t.settings.teacherChatNumberId })).toBeNull();
    fireEvent.click(await radio(T.modes.whatsapp));
    expect(picker().value).toBe('');
  });

  it('saves WhatsApp mode with the chosen number in one PUT and says so', async () => {
    mockApi.onWrite(() => ({ ...VIEW, mode: 'whatsapp', number_id: SALES }));
    const onNote = show(VIEW);
    fireEvent.click(await radio(T.modes.whatsapp));
    fireEvent.change(picker(), { target: { value: SALES } });
    fireEvent.click(await save());
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(T.saved));
    expect(mockApi.writes()).toMatchObject([
      { method: 'PUT', path: '/admin/teacher-chat', body: { mode: 'whatsapp', number_id: SALES } },
    ]);
  });

  it('«الرقم المعتاد» sends number_id null', async () => {
    mockApi.onWrite(() => VIEW);
    show({ ...VIEW, mode: 'whatsapp', number_id: SALES });
    await radio(T.modes.whatsapp);
    fireEvent.change(picker(), { target: { value: '' } });
    fireEvent.click(await save());
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({ body: { mode: 'whatsapp', number_id: null } });
  });

  it('a 409 is said in words', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'number_disabled' })));
    show(VIEW);
    fireEvent.click(await radio(T.modes.whatsapp));
    fireEvent.click(await save());
    expect(await screen.findByText(T.errors.number_disabled)).toBeTruthy();
  });

  it('without the ref secret WhatsApp cannot be chosen, and the page says why', async () => {
    show({ ...VIEW, ref_ready: false });
    expect((await radio(T.modes.whatsapp)).disabled).toBe(true);
    expect(screen.getByText(T.refNotReady)).toBeTruthy();
  });

  it('settings.read only: the choice is shown, nothing can be saved', async () => {
    show(VIEW, ['settings.read']);
    expect(await screen.findByText(T.readOnly)).toBeTruthy();
    expect((await radio(T.modes.whatsapp)).matches(':disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: T.save })).toBeNull();
  });
});
