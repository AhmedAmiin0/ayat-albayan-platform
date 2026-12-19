import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { PROFILE, REPLIES } from '@/features/messaging/inbox/saved-replies/lib/fixture';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer/ReplyComposer';
import { setStaged } from '@/features/messaging/inbox/saved-replies/lib/staged-store';
import { OPEN } from './picker-data.fixture';
import { box, options, showPicker } from './picker-harness';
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

describe('ReplyComposer: the button', () => {
  it('opens the picker with its own search; a click fills the box', async () => {
    show();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/me/profile'));
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies }));
    const search = await screen.findByRole('combobox', { name: S.search });
    fireEvent.change(search, { target: { value: 'معك' } });
    const [first] = await options();
    expect(first?.textContent).toContain('الترحيب');
    if (first) fireEvent.mouseDown(first);
    await waitFor(() => expect(box().value).toBe('السلام عليكم أم أحمد، معك سارة.'));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Esc in its search closes it and puts the focus back in the message box', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies }));
    const search = await screen.findByRole('combobox', { name: S.search });
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(screen.queryByRole('combobox')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(box()));
  });

  it('a failed load says so, with «أعد المحاولة»', async () => {
    routeFetch(apiFetch, [['/me/profile', PROFILE]]);
    renderWithClient(<ReplyComposer thread={thread(OPEN)} context={{}} leading={null} />);
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies }));
    expect(await screen.findByText(S.loadError)).toBeTruthy();
    routeFetch(apiFetch, [
      ['/saved-replies', REPLIES],
      ['/me/profile', PROFILE],
    ]);
    fireEvent.click(screen.getByRole('button', { name: S.retry }));
    expect(await options()).toHaveLength(2);
  });
});
