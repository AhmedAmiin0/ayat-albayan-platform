import { describe, expect, it } from 'vitest';
import { crmInboxStaleKeys } from '../crm-inbox-live';
import { crmInboxKeys } from '../crm-inbox.keys';
import { crmInboxMutations } from '../crm-inbox.mutations';
import type { CrmInboxCalls } from '../crm-inbox-api.types';

const ID = 'c0000000-0000-4000-8000-0000000000c1';
const event = (kind: string, payload: object = {}) => ({
  kind,
  payload: { conversation_id: ID, ...payload },
});

describe('crmInboxStaleKeys: the inbox events in the live map', () => {
  it('conversation.assigned and status_changed refresh the lists, the team and that chat', () => {
    for (const kind of ['conversation.assigned', 'conversation.status_changed'])
      expect(crmInboxStaleKeys(event(kind))).toEqual([
        crmInboxKeys.lists(),
        crmInboxKeys.team(),
        crmInboxKeys.chat(ID),
        crmInboxKeys.previews(),
      ]);
  });

  it('conversation.note_added refreshes only that chat’s notes (and the previews)', () => {
    expect(crmInboxStaleKeys(event('conversation.note_added', { note_id: ID }))).toEqual([
      crmInboxKeys.notes(ID),
      crmInboxKeys.previews(),
    ]);
  });

  it('another kind or a malformed payload refreshes nothing', () => {
    expect(crmInboxStaleKeys(event('lesson_room.started'))).toEqual([]);
    expect(
      crmInboxStaleKeys({ kind: 'conversation.assigned', payload: { conversation_id: 'x' } }),
    ).toEqual([]);
    expect(crmInboxStaleKeys(null)).toEqual([]);
  });
});

describe('crmInboxMutations: what each write makes stale', () => {
  const m = crmInboxMutations({} as CrmInboxCalls);

  it('claim, assign and status move the chat; a note only adds to its notes', () => {
    const moved = [crmInboxKeys.lists(), crmInboxKeys.team(), crmInboxKeys.chat(ID)];
    expect(m.claim.staleKeys({ id: ID })).toEqual(moved);
    expect(m.assign.staleKeys({ id: ID, profile_id: null })).toEqual(moved);
    expect(m.status.staleKeys({ id: ID, change: { action: 'close' } })).toEqual(moved);
    expect(m.addNote.staleKeys({ id: ID, body: 'x', mentions: [] })).toEqual([
      crmInboxKeys.notes(ID),
    ]);
    expect(m.read.staleKeys({ id: ID })).toEqual([crmInboxKeys.lists()]);
  });
});
