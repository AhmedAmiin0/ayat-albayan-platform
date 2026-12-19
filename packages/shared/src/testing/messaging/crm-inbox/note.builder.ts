import type { CrmInboxNote, CrmInboxPerson } from '../../../messaging';

const BASE: CrmInboxNote = {
  id: 'd1000000-0000-4000-8000-000000000001',
  conversation_id: 'c1000000-0000-4000-8000-000000000001',
  author: { id: 'a1000000-0000-4000-8000-000000000001', name: 'سلمى' },
  body: 'طلبت موعدًا مساءً',
  mentions: [],
  created_at: '2026-12-18T07:10:00.000Z',
  edited_at: null,
};

interface NoteBuilder {
  by: (author: CrmInboxPerson) => NoteBuilder;
  saying: (body: string) => NoteBuilder;
  mentioning: (ids: string[]) => NoteBuilder;
  edited: (at: string) => NoteBuilder;
  build: () => CrmInboxNote;
}

/** An internal note of a chat: `aNote().by(hind).mentioning([salma.id]).build()`. */
export function aNote(note: CrmInboxNote = BASE): NoteBuilder {
  return {
    by: (author) => aNote({ ...note, author }),
    saying: (body) => aNote({ ...note, body }),
    mentioning: (mentions) => aNote({ ...note, mentions }),
    edited: (at) => aNote({ ...note, edited_at: at }),
    build: () => note,
  };
}
