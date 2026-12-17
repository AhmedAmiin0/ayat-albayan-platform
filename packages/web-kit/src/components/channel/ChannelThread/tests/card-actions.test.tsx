import { currentServerNow } from '@ab/client-core';
import type { ChannelCard } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage, channelPage } from '@ab/web-kit/components/channel/channel.fixtures';
import { showThread } from '@ab/web-kit/components/channel/thread.testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.studentChannel.cards;
const LESSON = 'b1000000-0000-4000-8000-000000000001';
const REQ = 'b1000000-0000-4000-8000-000000000002';
const DONE = 'b1000000-0000-4000-8000-000000000003';
const AT = '2026-12-20T15:00:00.000Z';
const ago = (ms: number) => new Date(currentServerNow().getTime() - ms).toISOString();
const cardRow = (id: string, card: ChannelCard, msAgo: number) =>
  channelMessage({
    ...{ id, body: '', kind: 'card', card, created_at: ago(msAgo) },
    ...{ sender_role: 'system', sender_name: '' },
  });
const request = (id: string): ChannelCard => ({
  ...{ type: 'reschedule_request', request_id: id, lesson_id: LESSON, proposed_starts_at: AT },
});
const answer: ChannelCard = {
  ...{ type: 'reschedule_answer', request_id: DONE, lesson_id: LESSON, accepted: true },
  starts_at: AT,
};
const THREAD = [
  cardRow('r1', request(DONE), 90_000),
  cardRow('a1', answer, 60_000),
  cardRow('r2', request(REQ), 30_000),
];

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('card actions through the web thread', () => {
  it('the teacher answers the open request; an answered one keeps no buttons', async () => {
    mockApi.onRead(() => channelPage({ messages: THREAD }));
    mockApi.onWrite(() => ({}));
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    showThread('teacher', { cards: { onAccept, onDecline } });
    await screen.findAllByRole('group', { name: words.rescheduleRequest });
    expect(screen.getAllByRole('button', { name: words.accept })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: words.accept }));
    fireEvent.click(screen.getByRole('button', { name: words.accept }));
    fireEvent.click(screen.getByRole('button', { name: words.decline }));
    fireEvent.click(screen.getByRole('button', { name: words.declineSend }));
    expect(onAccept.mock.calls[0]?.[0]).toMatchObject({ request_id: REQ });
    expect(onDecline.mock.calls[0]?.[0]).toMatchObject({ request_id: REQ });
  });

  it('without card actions (the family) a request shows no buttons', async () => {
    mockApi.onRead(() => channelPage({ messages: THREAD }));
    mockApi.onWrite(() => ({}));
    showThread('portal');
    await screen.findAllByRole('group', { name: words.rescheduleRequest });
    expect(screen.queryByRole('button', { name: words.accept })).toBeNull();
  });

  it('the bar the page gives sits under the thread head', async () => {
    mockApi.onRead(() => channelPage({ messages: THREAD }));
    mockApi.onWrite(() => ({}));
    showThread('teacher', { bar: <p>live bar</p> });
    const bar = await screen.findByText('live bar');
    const thread = bar.closest('section');
    expect(thread && within(thread).getByText('live bar')).toBeTruthy();
  });
});
