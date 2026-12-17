import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { HIDE, SALES, STOPPED, T, VIEW, showTab } from './teacher-chat.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

const radio = (name: string) => screen.findByRole<HTMLInputElement>('radio', { name });
const save = () => screen.findByRole<HTMLButtonElement>('button', { name: T.save });
const picker = () =>
  screen.getByRole<HTMLSelectElement>('combobox', { name: t.settings.teacherChatNumberId });
const held = () => screen.getByTestId('held').textContent;
const toggle = () => fireEvent.click(screen.getByRole('button', { name: HIDE }));

afterEach(() => mockApi.reset());

describe('teacher chat drafts (docs/71 Part 2)', () => {
  it('a stopped saved number shows as the usual one with a warning, and saves as null', async () => {
    mockApi.onWrite(() => ({ ...VIEW, mode: 'whatsapp' }));
    show({ ...VIEW, mode: 'whatsapp', number_id: STOPPED });
    expect(await screen.findByText(T.staleNumber)).toBeTruthy();
    expect(picker().value).toBe('');
    fireEvent.click(await save());
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({ body: { mode: 'whatsapp', number_id: null } });
  });

  it('a live saved number shows no warning', async () => {
    show({ ...VIEW, mode: 'whatsapp', number_id: SALES });
    expect(await radio(T.modes.whatsapp)).toBeTruthy();
    expect(screen.queryByText(T.staleNumber)).toBeNull();
  });

  it('the draft outlives leaving the tab, and going back to the saved choice clears it', async () => {
    show(VIEW);
    fireEvent.click(await radio(T.modes.whatsapp));
    expect(held()).toBe('whatsapp');
    toggle();
    expect(screen.queryByRole('radio')).toBeNull();
    toggle();
    expect((await radio(T.modes.whatsapp)).checked).toBe(true);
    expect((await save()).disabled).toBe(false);
    fireEvent.click(await radio(T.modes.app));
    expect(held()).toBe('');
  });

  it('a save clears the held draft', async () => {
    mockApi.onWrite(() => ({ ...VIEW, mode: 'whatsapp' }));
    const onNote = show(VIEW);
    fireEvent.click(await radio(T.modes.whatsapp));
    fireEvent.click(await save());
    await waitFor(() => expect(onNote).toHaveBeenCalledWith(T.saved));
    expect(held()).toBe('');
  });
});

function show(view: typeof VIEW) {
  return showTab({ api: mockApi, view });
}
