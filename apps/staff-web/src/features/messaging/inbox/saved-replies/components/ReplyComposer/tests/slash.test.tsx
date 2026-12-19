import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { PROFILE, REPLIES } from '@/features/messaging/inbox/saved-replies/lib/fixture';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer/ReplyComposer';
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

function show(replies = REPLIES) {
  routeFetch(apiFetch, [
    ['/saved-replies', replies],
    ['/me/profile', PROFILE],
  ]);
  renderWithClient(
    <div>
      <p>المحادثة</p>
      <ReplyComposer
        thread={thread({ session_open: true, display_name: 'أم أحمد' })}
        context={{}}
        leading={null}
      />
    </div>,
  );
}
const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });
const type = (text: string) => fireEvent.change(box(), { target: { value: text } });
const listbox = () => screen.findByRole('listbox', { name: S.listLabel });

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  clearDraft(PHONE);
});

describe('the «/» list, as WhatsApp Business', () => {
  it('rows: «/title» isolated in the accent, the text on two lines, a paperclip with a file', async () => {
    show();
    type('/');
    const [first, prices] = within(await listbox()).getAllByRole('option');
    const title = first?.querySelector('bdi');
    expect(title?.textContent).toBe('/الترحيب');
    expect(title?.className).toContain('text-lapis');
    expect(first?.querySelector('[dir="auto"]')?.className).toContain('line-clamp-2');
    expect(prices?.textContent).toContain(S.hasAttachment);
  });

  it('the typed letters are bold in the title and the text', async () => {
    show();
    type('/قائمة');
    const [prices] = within(await listbox()).getAllByRole('option');
    expect([...(prices?.querySelectorAll('strong') ?? [])].map((b) => b.textContent)).toEqual([
      'قائمة',
    ]);
    type('/ترح');
    const [welcome] = within(await listbox()).getAllByRole('option');
    expect(welcome?.querySelector('bdi strong')?.textContent).toBe('ترح');
  });

  it('closes when the «/» is deleted, and on a press outside the composer (not inside it)', async () => {
    show();
    type('/');
    await listbox();
    type('');
    expect(screen.queryByRole('listbox')).toBeNull();
    type('/');
    await listbox();
    fireEvent.pointerDown(box());
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.pointerDown(screen.getByText('المحادثة'));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('↑ wraps to the last row; Enter replaces only the «/query» and sends nothing', async () => {
    show();
    type('سطر أول\n/');
    await listbox();
    fireEvent.keyDown(box(), { key: 'ArrowUp' });
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(box().value).toBe('سطر أول\nهل وصلتكم الرسالة؟');
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('after Esc, deleting the «/» and typing it again opens the list again', async () => {
    show();
    type('/ت');
    await listbox();
    fireEvent.keyDown(box(), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    type('');
    type('/');
    expect(await listbox()).toBeTruthy();
  });

  it('a new search starts on its first match', async () => {
    show();
    type('/');
    await listbox();
    fireEvent.keyDown(box(), { key: 'ArrowDown' });
    type('/ا');
    const [first] = within(await listbox()).getAllByRole('option');
    expect(first?.getAttribute('aria-selected')).toBe('true');
  });

  it('the button panel says how to use «/» when there is nothing yet', async () => {
    show([]);
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.quickReplies }));
    expect(await screen.findByText(S.slashHint)).toBeTruthy();
  });
});
