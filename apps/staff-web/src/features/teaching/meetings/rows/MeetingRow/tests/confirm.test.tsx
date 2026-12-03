import { mockCall, byPath, bySend } from '@ab/testing/mock-call';
import type { MeetingView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { MeetingRow } from '@/features/teaching/meetings/rows/MeetingRow';
import { meetingRow } from '@/features/teaching/meetings/meeting-fixture';

const api = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn() }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => api.fetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => api.send(...args)));

const L = t.meetings.internal;

function show(meeting: MeetingView = meetingRow()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul>
        <MeetingRow meeting={meeting} tz="Asia/Riyadh" />
      </ul>
    </QueryClientProvider>,
  );
}

function pick(label: string) {
  const name = t.common.rowActions.replace('{name}', 'اجتماع الإدارة');
  fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
  return screen.getByRole('dialog');
}

describe('MeetingRow: ending a meeting or replacing its link asks first', () => {
  afterEach(() => {
    cleanup();
    api.send.mockReset();
  });

  it('keeps «ادخل» as the only visible action and puts end last in the row menu', () => {
    show();
    expect(screen.queryByRole('button', { name: L.end })).toBeNull();
    expect(screen.queryByRole('button', { name: L.newLink })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /اجتماع الإدارة/ }));
    const items = screen.getAllByRole('menuitem').map((i) => i.textContent);
    expect(items.at(-1)).toBe(L.end);
    expect(items).toContain(L.newLink);
  });

  it('«إنهاء» posts nothing until confirmed, then ends the meeting', async () => {
    api.send.mockResolvedValue(undefined);
    show();
    const dialog = pick(L.end);
    expect(within(dialog).getByText(L.endConfirm)).toBeTruthy();
    expect(api.send).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: L.endYes }));
    await waitFor(() => expect(api.send).toHaveBeenCalledWith('POST', '/meetings/m-1/end'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('cancelling the new-link confirm keeps the current link', () => {
    show();
    const dialog = pick(L.newLink);
    expect(within(dialog).getByText(L.newLinkHint)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.send).not.toHaveBeenCalled();
  });

  it('a refused end stays in the dialog with the error', async () => {
    api.send.mockRejectedValue(new Error('refused'));
    show();
    const dialog = pick(L.end);
    fireEvent.click(within(dialog).getByRole('button', { name: L.endYes }));
    expect(await within(dialog).findByText(t.common.error)).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('a meeting I do not manage has no row menu', () => {
    show(meetingRow({ can_manage: false }));
    expect(screen.queryByRole('button', { name: /اجتماع الإدارة/ })).toBeNull();
  });
});
