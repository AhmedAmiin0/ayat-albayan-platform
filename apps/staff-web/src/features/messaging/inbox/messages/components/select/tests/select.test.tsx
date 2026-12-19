import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { bar, FIRST, marks, renderChat, SECOND, startSelecting } from './select-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const writeText = vi.fn();
const count = (n: number) => counted(t.inbox.select.count, n);

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => mockApi.reset());

describe('one-tap copy', () => {
  it('the bubble’s own «نسخ» copies its text at once and says «تم النسخ»', async () => {
    renderChat();
    fireEvent.click(screen.getAllByRole('button', { name: t.inbox.copy.action })[0] as HTMLElement);
    expect(writeText).toHaveBeenCalledWith('Can we move the time?');
    expect(await screen.findByText('تم النسخ')).toBeTruthy();
  });
});

describe('«تحديد عدة رسائل»', () => {
  it('no bar until it starts; then the picked bubble is marked and the bar counts it', () => {
    renderChat();
    expect(screen.queryByRole('toolbar', { name: t.inbox.multi.bar })).toBeNull();
    startSelecting();
    expect(bar().getByText(count(1))).toBeTruthy();
    expect(marks().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(screen.queryByRole('button', { name: t.inbox.reply.menu })).toBeNull();
  });

  it('each mark is named by its message, so a screen reader knows which one it picks', () => {
    renderChat();
    startSelecting();
    expect(marks().map((b) => b.getAttribute('aria-label'))).toEqual([
      `${t.inbox.select.check}: ${FIRST.body ?? ''}`,
      `${t.inbox.select.check}: ${SECOND.body ?? ''}`,
    ]);
  });

  it('a tap on a mark picks or drops that message', () => {
    renderChat();
    startSelecting();
    fireEvent.click(marks()[1] as HTMLElement);
    expect(bar().getByText(count(2))).toBeTruthy();
    expect(count(2)).toBe(t.inbox.select.count.two);
    fireEvent.click(marks()[0] as HTMLElement);
    expect(bar().getByText(count(1))).toBeTruthy();
  });

  it('copies them as one text, oldest first, «الاسم · الوقت» over each, then leaves the mode', async () => {
    renderChat();
    startSelecting();
    fireEvent.click(marks()[1] as HTMLElement);
    fireEvent.click(bar().getByRole('button', { name: t.inbox.copy.action }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith(
      'Umm Yusuf · 18 ديسمبر 10:52 ص\nCan we move the time?\n\nZahra · 18 ديسمبر 10:55 ص\nYes, God willing',
    );
    expect(await screen.findByText(t.inbox.copy.done)).toBeTruthy();
    expect(screen.queryByRole('toolbar', { name: t.inbox.multi.bar })).toBeNull();
  });

  it('«إلغاء التحديد» leaves the mode and brings the bubble tools back', () => {
    renderChat();
    startSelecting();
    fireEvent.click(bar().getByRole('button', { name: t.crm.inbox.select.clear }));
    expect(screen.queryByRole('toolbar', { name: t.inbox.multi.bar })).toBeNull();
    expect(screen.getAllByRole('button', { name: t.inbox.reply.menu })).toHaveLength(2);
  });
});
