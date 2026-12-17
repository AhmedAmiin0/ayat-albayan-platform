import { currentServerNow } from '@ab/client-core';
import { screen, within } from '@testing-library/react';
import { counted } from '@ab/core';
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

const LESSON = 'b1000000-0000-4000-8000-000000000001';
const at = (msAgo: number) => new Date(currentServerNow().getTime() - msAgo).toISOString();
const ended = { type: 'lesson_ended', lesson_id: LESSON, minutes: 45 } as const;

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('a lesson card in the web thread', () => {
  it('draws the card centred among the messages, never as a person bubble', async () => {
    const messages = [
      channelMessage({ id: 'a', body: 'السلام عليكم', created_at: at(60_000) }),
      channelMessage({
        ...{ id: 'k', body: 'انتهت الحلقة', kind: 'card', card: ended, created_at: at(1000) },
        ...{ sender_role: 'system', sender_name: '' },
      }),
    ];
    mockApi.onRead(() => channelPage({ messages }));
    mockApi.onWrite(() => ({}));
    showThread('portal');
    const title = counted(t.studentChannel.cards.lessonEnded, 45);
    const card = await screen.findByRole('group', { name: title });
    expect(card.textContent).toContain(title);
    expect(within(card).queryByText(t.studentChannel.roles.system)).toBeNull();
    expect(screen.getByText('السلام عليكم')).toBeTruthy();
  });
});
