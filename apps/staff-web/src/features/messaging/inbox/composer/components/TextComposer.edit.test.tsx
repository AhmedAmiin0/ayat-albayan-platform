import { CORRECTION_PREFIX_ROOM, WA_TEXT_MAX } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { clearTabMemories } from '@/features/messaging/inbox/shared/tab-memory';
import {
  box,
  editBar,
  OWN,
  pickEdit,
  showChat,
} from '@/features/messaging/inbox/testing/correction-harness';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.inbox.correction;
const PATH = '/threads/%2B966501234567/text';
const bar = () => {
  const el = editBar();
  if (!el) throw new Error('no edit bar');
  return el;
};
const sendText = (text: string) => {
  fireEvent.change(box(), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
};

afterEach(() => {
  mockApi.reset('write');
  clearTabMemories();
});

describe('«تعديل» in the text box (owner 2026-11-07)', () => {
  it('the bar shows the original’s first line and says the family gets a «تصحيح:» reply', () => {
    showChat();
    pickEdit();
    expect(within(bar()).getByText('The lesson is at five')).toBeTruthy();
    expect(within(bar()).queryByText(/See you then/)).toBeNull();
    expect(screen.getByText(c.note)).toBeTruthy();
  });

  it('✕ leaves edit mode, brings back the draft from before it and focuses the box', () => {
    showChat();
    fireEvent.change(box(), { target: { value: 'مسودتي' } });
    pickEdit();
    expect(box().value).toBe(OWN.body);
    fireEvent.click(within(bar()).getByRole('button', { name: c.cancel }));
    expect(editBar()).toBeNull();
    expect(box().value).toBe('مسودتي');
    expect(document.activeElement).toBe(box());
  });

  it('the send carries correctsId (no replyToMessageId, no prefix); a sent one clears the bar', async () => {
    mockApi.onWrite(() =>
      sentText({
        id: uid('fix'),
        body: 'تصحيح: الحلقة الساعة السادسة',
        corrects_id: OWN.id,
      }),
    );
    showChat();
    pickEdit();
    sendText('الحلقة الساعة السادسة');
    await waitFor(() => expect(editBar()).toBeNull());
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: PATH,
      body: {
        text: 'الحلقة الساعة السادسة',
        clientRequestId: expect.any(String),
        correctsId: OWN.id,
      },
    });
  });

  it('a replayed earlier row keeps the bar and brings the text back (review of #694)', async () => {
    const first = { body: 'تصحيح: الحلقة الساعة', corrects_id: OWN.id, replayed: true };
    mockApi.onWrite(() => sentText({ id: uid('fix'), ...first }));
    showChat();
    pickEdit();
    sendText('الساعة');
    expect((await screen.findByRole('alert')).textContent).toContain(t.inbox.error.send_replayed);
    expect(editBar()).toBeTruthy();
    expect(box().value).toBe('الساعة');
  });

  it('a refused correction keeps the bar and says why', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(403, { code: 'not_your_message' })));
    showChat();
    pickEdit();
    sendText('الساعة السادسة');
    expect((await screen.findByRole('alert')).textContent).toContain(c.errors.not_your_message);
    expect(editBar()).toBeTruthy();
  });

  it('«رد» and «تعديل» exclude each other', () => {
    showChat();
    pickEdit();
    fireEvent.click(screen.getByRole('button', { name: t.inbox.reply.action }));
    expect(editBar()).toBeNull();
    expect(screen.getByRole('group', { name: t.inbox.reply.strip })).toBeTruthy();
    pickEdit();
    expect(screen.queryByRole('group', { name: t.inbox.reply.strip })).toBeNull();
    expect(editBar()).toBeTruthy();
  });

  it('in edit mode the box leaves room for «تصحيح: » (round 4, item 4)', () => {
    showChat();
    pickEdit();
    sendText('ن'.repeat(WA_TEXT_MAX - CORRECTION_PREFIX_ROOM + 1));
    expect(screen.getByText(t.inbox.composer.tooLong)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });
});
