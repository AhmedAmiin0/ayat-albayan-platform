import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { setStaged } from '@/features/messaging/inbox/saved-replies/lib/staged-store';
import { box, options, showPicker, type } from './picker-harness';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.savedReplies;
const show = () => showPicker(apiFetch);

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  clearDraft(PHONE);
  setStaged(PHONE, null);
});

describe('ReplyComposer: «/» opens the picker', () => {
  it('opens on «/» at the start or after a newline, not inside a sentence', async () => {
    show();
    type('نعم/لا');
    expect(screen.queryByRole('listbox')).toBeNull();
    type('سطر\n/');
    expect(await options()).toHaveLength(3);
    type('/');
    expect(await options()).toHaveLength(3);
  });

  it('the text after «/» searches title and text over both tabs, as WhatsApp: no tabs, no search box', async () => {
    show();
    type('/قائمة');
    expect((await options()).map((o) => o.textContent)).toEqual([
      expect.stringContaining('الأسعار'),
    ]);
    type('/');
    expect((await options()).map((o) => o.textContent)).toEqual([
      expect.stringContaining('/الترحيب'),
      expect.stringContaining('/الأسعار'),
      expect.stringContaining('/متابعة'),
    ]);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('Enter fills the box with the placeholders resolved and sends nothing; ↓ moves', async () => {
    show();
    type('/');
    await options();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/me/profile'));
    fireEvent.keyDown(box(), { key: 'Enter' });
    await waitFor(() => expect(box().value).toBe('السلام عليكم أم أحمد، معك سارة.'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(apiSend).not.toHaveBeenCalled();
    type('/');
    await options();
    fireEvent.keyDown(box(), { key: 'ArrowDown' });
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(box().value).toBe('تجد قائمة أسعار أحمد مرفقة.');
    expect(screen.getByText('الأسعار.pdf')).toBeTruthy();
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('Enter on an empty list (no match) is still taken: the «/…» text is never sent', async () => {
    show();
    type('/لا يوجد');
    expect(await screen.findByText(S.noMatch)).toBeTruthy();
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(box().value).toBe('/لا يوجد');
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('Esc closes it, and more typing after the same «/» does not reopen it', async () => {
    show();
    type('/');
    await options();
    fireEvent.keyDown(box(), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    type('/ت');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
