import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WA_TEXT_MAX } from '@ab/shared';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { TextComposer } from './TextComposer';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('write');
  vi.restoreAllMocks();
  clearDraft(PHONE);
});

const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });

/** 200 lines, 5,000 characters in all: 24 a line, the last one 25. */
const LONG = `${Array.from({ length: 200 }, (_, i) => `${String(i + 1).padStart(3, '0')} ${'ق'.repeat(20)}`).join('\n')}.`;

describe('TextComposer: a long text (docs/77 Task 9)', () => {
  it('5,000 characters on 200 lines: kept whole, caret at the end, no inner scroll', () => {
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockReturnValue(4800);
    renderWithClient(<TextComposer phone={PHONE} />);
    fireEvent.change(box(), { target: { value: LONG } });
    box().focus();
    box().setSelectionRange(LONG.length, LONG.length);
    expect(LONG).toHaveLength(5000);
    expect(box().value).toBe(LONG);
    expect(box().value.split('\n')).toHaveLength(200);
    expect(box().selectionEnd).toBe(5000);
    expect(box().style.height).toBe('4800px');
    expect(box().className).toContain('overflow-y-hidden');
    expect(['auto', 'scroll']).not.toContain(box().style.overflowY);
  });

  it('send sends all of it: one WhatsApp text holds 4096, two texts cut at a line break', async () => {
    mockApi.onWrite((r) => {
      const { text } = r.body as { text: string };
      return sentText({ id: uid(`m-${String(text.length)}`), status: 'queued', body: text });
    });
    renderWithClient(<TextComposer phone={PHONE} />);
    fireEvent.change(box(), { target: { value: LONG } });
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
    const parts = mockApi.writes().map((w) => (w.body as { text: string }).text);
    expect(parts.every((p) => p.length <= WA_TEXT_MAX)).toBe(true);
    expect(parts.join('\n')).toBe(LONG);
    const bodies = mockApi.writes().map((w) => w.body as { clientRequestId: string });
    const ids = bodies.map((b) => b.clientRequestId);
    expect(new Set(ids).size).toBe(2);
    await waitFor(() => expect(box().value).toBe(''));
  });

  it('a refused first part puts the whole text back, nothing lost', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('offline')));
    renderWithClient(<TextComposer phone={PHONE} />);
    fireEvent.change(box(), { target: { value: LONG } });
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    await waitFor(() => expect(box().value).toBe(LONG));
  });
});

describe('TextComposer: the new box', () => {
  it('the text on its own row, the tools under it: emoji first, send last', () => {
    renderWithClient(<TextComposer phone={PHONE} leading={<span data-testid="chat-tools" />} />);
    const tools = box().parentElement?.nextElementSibling;
    expect(tools?.querySelector('[data-testid="chat-tools"]')).toBeTruthy();
    expect(tools?.firstElementChild?.getAttribute('aria-label')).toBe(t.crm.inbox.composer.emoji);
    expect(tools?.lastElementChild?.getAttribute('aria-label')).toBe(t.crm.inbox.composer.send);
  });

  it('reads its own direction for Arabic and English replies', () => {
    renderWithClient(<TextComposer phone={PHONE} />);
    expect(box().getAttribute('dir')).toBe('auto');
  });

  it('an IME still composing keeps its Enter; Enter after it sends', async () => {
    mockApi.onWrite(() => sentText({ id: uid('m-ime'), status: 'queued' }));
    renderWithClient(<TextComposer phone={PHONE} />);
    fireEvent.change(box(), { target: { value: 'مرحبا' } });
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true });
    expect(mockApi.writes()).toHaveLength(0);
    fireEvent.keyDown(box(), { key: 'Enter' });
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  });
});
