import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';
import {
  action,
  button,
  fakeTab,
  held,
  HELD_ID,
  renderBubble,
} from '@/features/messaging/inbox/messages/whatsapp-send/whatsapp-send.test-util';
import { bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PENDING = '2026-11-06T12:08:00Z';

describe('«أرسل عبر واتساب» in the web bubble: where it shows', () => {
  it('a held text: the hint and the action; no old «أرسلها بنفسك», no «تراجع»', () => {
    renderBubble({ click_to_chat: 'https://wa.me/966500000001?text=x' });
    expect(screen.getByText(t.messages.whatsappSend.hint)).toBeTruthy();
    expect(action()).toBeTruthy();
    expect(screen.queryByText(t.messages.clickToChat)).toBeNull();
    expect(screen.queryByText('تراجع')).toBeNull();
  });

  it.each(['reopen_failed', 'hold_expired', '131047'])('failed %s: shown', (code) => {
    renderBubble({ status: 'failed', error_code: code });
    expect(action()).toBeTruthy();
  });

  it.each<[string, object]>([
    ['a file', { media_mime: 'image/jpeg' }],
    ['another failure', { status: 'failed', error_code: 'network' }],
    ['an inbound message', { direction: 'inbound' }],
    ['a sent text', { status: 'sent', error_code: null }],
  ])('%s: not shown', (_name, patch) => {
    renderBubble(patch);
    expect(action()).toBeNull();
  });

  it('teacher mode: never shown', () => {
    renderBubble({}, 'teacher');
    expect(action()).toBeNull();
  });
});

describe('«أرسل عبر واتساب»: the pending window', () => {
  const tab = fakeTab();
  let open: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.mocked(apiSend).mockReset();
    open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  });
  afterEach(() => open.mockRestore());

  it('while pending: «جارٍ الإرسال من واتساب…» and «افتح واتساب مجددًا», never «تراجع»', () => {
    renderBubble({ app_send_until: PENDING });
    expect(screen.getByText(new RegExp(t.messages.whatsappSend.pending))).toBeTruthy();
    expect(button(t.messages.whatsappSend.openAgain)).toBeTruthy();
    expect(action()).toBeNull();
    expect(screen.queryByText('تراجع')).toBeNull();
  });

  it('the window and its grace passed (sweep not run yet): the offer again', () => {
    renderBubble({ app_send_until: '2026-11-06T11:40:00Z' });
    expect(action()).toBeTruthy();
    expect(button(t.messages.whatsappSend.openAgain)).toBeNull();
  });

  it('«افتح واتساب مجددًا» calls app-send again (extends it), then opens WhatsApp Web', async () => {
    vi.mocked(apiSend).mockResolvedValue(message({ ...held, app_send_until: PENDING }));
    renderBubble({ app_send_until: PENDING });
    fireEvent.click(button(t.messages.whatsappSend.openAgain) as HTMLElement);
    await waitFor(() => expect(tab.location.replace).toHaveBeenCalled());
    expect(apiSend).toHaveBeenCalledWith('POST', `/messages/${HELD_ID}/app-send`);
  });
});
