import type { CrmInboxNote, CrmInboxNoteAdd, CrmInboxNotes, CrmInboxPreviewRole } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { maskBody } from '@/common/rules/phone-mask';
import {
  CrmInboxAccess,
  personOf,
  teacherName,
  type CrmViewer,
} from '@/modules/messaging/numbers/crm/inbox/access';
import {
  CrmInboxRepo,
  CrmNotesRepo,
  type CrmNoteRow,
} from '@/modules/messaging/numbers/crm/inbox/store';

interface NoteReader {
  viewer: CrmViewer;
  people: ReadonlyMap<string, string>;
  /** Whom a masked reader may find mentioned beside herself. */
  office: ReadonlySet<string>;
}

/** A colleague who teaches is mentioned in a chat she holds, so a mention would name the holder. */
const mentionsFor = (mentions: string[], { viewer, office }: NoteReader): string[] =>
  viewer.masked ? mentions.filter((id) => id === viewer.id || office.has(id)) : mentions;

/** The note as its reader may read it: a teacher without its numbers. Storage keeps the text. */
const toNote = (r: CrmNoteRow, reader: NoteReader): CrmInboxNote => ({
  id: r.id,
  conversation_id: r.conversation_id,
  author: personOf(r.author_id, reader.people) ?? { id: r.author_id, name: '' },
  body: reader.viewer.masked ? maskBody(r.body) : r.body,
  mentions: mentionsFor(r.mentions, reader),
  created_at: r.created_at,
  edited_at: r.edited_at,
});

/** A teacher never reads a number, even one saved as a colleague's name. */
const namesFor = (viewer: CrmViewer, names: ReadonlyMap<string, string>) =>
  viewer.masked
    ? new Map([...names].map(([id, name]) => [id, teacherName(name) ?? ''] as const))
    : names;

/**
 * A chat's internal notes (docs/77-crm-inbox-plan): the team's own, never sent, forwarded or
 * copied. Only who sees the chat reads or writes them, a teacher their own chats; a mention must
 * name someone who sees the chat too (400 invalid_mention), each once. A teacher names only the
 * office.
 */
@Injectable()
export class CrmNotesService {
  constructor(
    private readonly access: CrmInboxAccess,
    private readonly notes: CrmNotesRepo,
    private readonly people: CrmInboxRepo,
  ) {}

  async list(input: { id: string; user: AuthUser; as?: CrmInboxPreviewRole }) {
    const viewer = this.access.viewer(input.user, input.as);
    await this.access.assertSees(viewer, input.id);
    const found = await this.notes.list(input.id);
    const reader = await this.reader(viewer, found);
    const notes: CrmInboxNotes = { items: found.map((n) => toNote(n, reader)) };
    return notes;
  }

  async add(input: { id: string; user: AuthUser; body: CrmInboxNoteAdd }): Promise<CrmInboxNote> {
    const viewer = this.access.viewer(input.user);
    await this.access.assertSees(viewer, input.id);
    const mentions = [...new Set(input.body.mentions)];
    const allowed = await this.mentionable(viewer, { id: input.id, profiles: mentions });
    if (mentions.some((m) => !allowed.has(m))) throw badRequest('invalid_mention');
    const added = await this.notes.add({
      conversationId: input.id,
      authorId: viewer.id,
      body: input.body.body,
      mentions,
    });
    const row: CrmNoteRow = {
      ...added,
      conversation_id: input.id,
      author_id: viewer.id,
      body: input.body.body,
      mentions,
      edited_at: null,
    };
    return toNote(row, await this.reader(viewer, [row]));
  }

  private async reader(viewer: CrmViewer, notes: readonly CrmNoteRow[]): Promise<NoteReader> {
    const [names, office] = await Promise.all([
      this.people.names(notes.map((n) => n.author_id)),
      viewer.masked && notes.some((n) => n.mentions.length > 0) ? this.office() : new Set<string>(),
    ]);
    return { viewer, people: namesFor(viewer, names), office };
  }

  private async office(): Promise<ReadonlySet<string>> {
    return new Set((await this.people.team()).map((p) => p.profile_id));
  }

  /**
   * A colleague who teaches sees the chat only while they hold it, so an answer about one would
   * tell a teacher who holds it. The office sees every chat.
   */
  private async mentionable(viewer: CrmViewer, ask: { id: string; profiles: readonly string[] }) {
    const seers = await this.people.seers({ ...ask, asRole: null });
    if (!viewer.masked || ask.profiles.length === 0) return seers;
    return new Set([...(await this.office())].filter((id) => seers.has(id)));
  }
}
