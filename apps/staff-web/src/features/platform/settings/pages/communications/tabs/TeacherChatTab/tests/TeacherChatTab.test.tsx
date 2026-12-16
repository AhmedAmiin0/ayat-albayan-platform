import type { TeacherChatView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { TeacherChatTab } from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

const T = t.teacherChatAdmin;
const SALES = 'a0000000-0000-4000-8000-000000000001';
const VIEW: TeacherChatView = {
  mode: 'app',
  number_id: null,
  ref_ready: true,
  numbers: [{ id: SALES, label: 'رقم المبيعات', purpose: 'chat' }],
};

function show(view: TeacherChatView, permissions = ['settings.read', 'settings.write']) {
  mockApi.answer('GET', '/auth/me', { id: 'u1', email: null, role: 'admin', permissions });
  mockApi.answer('GET', '/admin/teacher-chat', view);
  const onNote = vi.fn();
  renderWithClient(<TeacherChatTab onNote={onNote} />);
  return onNote;
}

const radio = (name: string) => screen.findByRole<HTMLInputElement>('radio', { name });
const save = () => screen.findByRole<HTMLButtonElement>('button', { name: T.save });

afterEach(() => mockApi.reset());

describe('«التواصل» → «محادثات المعلمين» (docs/71 Part 2)', () => {
  it('shows the saved mode and number; save waits for a change', async () => {
    show(VIEW);
    expect((await radio(T.modes.app)).checked).toBe(true);
    const picker = screen.getByRole<HTMLSelectElement>('combobox', {
      name: t.settings.teacherChatNumberId,
    });
    expect([...picker.options].map((o) => o.textContent)).toEqual([T.usualNumber, 'رقم المبيعات']);
    expect((await save()).disabled).toBe(true);
  });

  it('saves WhatsApp mode with the chosen number in one PUT and says so', async () => {
    mockApi.onWrite(() => ({ ...VIEW, mode: 'whatsapp', number_id: SALES }));
    const onNote = show(VIEW);
    fireEvent.click(await radio(T.modes.whatsapp));
    const picker = screen.getByRole('combobox', { name: t.settings.teacherChatNumberId });
    fireEvent.change(picker, { target: { value: SALES } });
    fireEvent.click(await save());
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(T.saved));
    expect(mockApi.writes()).toMatchObject([
      { method: 'PUT', path: '/admin/teacher-chat', body: { mode: 'whatsapp', number_id: SALES } },
    ]);
  });

  it('«الرقم المعتاد» sends number_id null', async () => {
    mockApi.onWrite(() => VIEW);
    show({ ...VIEW, number_id: SALES });
    await radio(T.modes.app);
    const picker = screen.getByRole('combobox', { name: t.settings.teacherChatNumberId });
    fireEvent.change(picker, { target: { value: '' } });
    fireEvent.click(await save());
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({ body: { mode: 'app', number_id: null } });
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
