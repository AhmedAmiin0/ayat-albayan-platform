import type { EventOf } from '@ab/shared';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events/event-listeners';
import { PushService } from '@/common/push/push.service';
import { CrmInboxRepo, CrmNotesRepo } from '@/modules/messaging/numbers/crm/inbox/store';

type Added = EventOf<'conversation.note_added'>;

/** The bell row's text: the note's start, never the whole of a long note. */
const EXCERPT = 120;

/**
 * conversation.note_added → one bell row per mentioned person, kind inbox_mention, the bell only
 * (no push, WhatsApp or email). Idempotent: PushService keys the row
 * `inbox_mention:<note_id>:<profile_id>`, so a retried delivery rings no one twice.
 */
@Injectable()
export class InboxMentionListener implements OnModuleInit {
  constructor(
    private readonly listeners: EventListeners,
    private readonly notes: CrmNotesRepo,
    private readonly people: CrmInboxRepo,
    private readonly push: PushService,
  ) {}

  onModuleInit(): void {
    this.listeners.register({ 'conversation.note_added': (e) => this.added(e) });
  }

  async added(event: Added): Promise<void> {
    const note = await this.notes.note(event.payload.note_id);
    if (!note || note.mentions.length === 0) return;
    const names = await this.people.names([note.author_id]);
    await this.push.notifyProfiles({
      kind: 'inbox_mention',
      profileIds: note.mentions.filter((id) => id !== note.author_id),
      subject: note.id,
      vars: { name: names.get(note.author_id) ?? '', body: note.body.slice(0, EXCERPT) },
      data: { conversationId: note.conversation_id },
      bellOnly: true,
    });
  }
}
