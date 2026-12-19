import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { PushService } from '@/common/push/push.service';
import { InboxMentionListener } from '@/modules/messaging/numbers/crm/inbox/notes/inbox-mention.listener';
import type { CrmInboxRepo, CrmNotesRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const NOTE = 'e0000000-0000-4000-8000-0000000000e1';
const CHAT = 'c0000000-0000-4000-8000-0000000000c1';
const AUTHOR = 'a0000000-0000-4000-8000-000000000002';
const event = {
  id: NOTE,
  occurred_at: '2026-12-18T08:00:00.000Z',
  kind: 'conversation.note_added' as const,
  payload: { conversation_id: CHAT, note_id: NOTE },
};

function setup(mentions: string[]) {
  const note = vi.fn(async () => ({
    id: NOTE,
    conversation_id: CHAT,
    author_id: AUTHOR,
    body: 'راجعي الباقة',
    mentions,
    created_at: event.occurred_at,
    edited_at: null,
  }));
  const names = vi.fn(async () => new Map([[AUTHOR, 'سارة']]));
  const notifyProfiles = vi.fn(async () => undefined);
  const listeners = new EventListeners();
  const listener = new InboxMentionListener(
    listeners,
    { note } as unknown as CrmNotesRepo,
    { names } as unknown as CrmInboxRepo,
    { notifyProfiles } as unknown as PushService,
  );
  listener.onModuleInit();
  return { listeners, notifyProfiles };
}

describe('InboxMentionListener: one bell row per mention, never a push', () => {
  it('rings each mentioned person once, bell only, keyed by the note', async () => {
    const s = setup(['p1', 'p2']);
    await s.listeners.handlers()['conversation.note_added'](event);
    expect(s.notifyProfiles).toHaveBeenCalledTimes(1);
    expect(s.notifyProfiles).toHaveBeenCalledWith({
      kind: 'inbox_mention',
      profileIds: ['p1', 'p2'],
      subject: NOTE,
      vars: { name: 'سارة', body: 'راجعي الباقة' },
      data: { conversationId: CHAT },
      bellOnly: true,
    });
  });

  it('no mention, no bell; the author never rings themself', async () => {
    const none = setup([]);
    await none.listeners.handlers()['conversation.note_added'](event);
    expect(none.notifyProfiles).not.toHaveBeenCalled();
    const self = setup([AUTHOR, 'p1']);
    await self.listeners.handlers()['conversation.note_added'](event);
    expect(self.notifyProfiles).toHaveBeenCalledWith(
      expect.objectContaining({ profileIds: ['p1'] }),
    );
  });
});
