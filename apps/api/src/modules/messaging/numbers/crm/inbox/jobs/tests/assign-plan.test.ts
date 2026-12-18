import { describe, expect, it } from 'vitest';
import { assignPlan } from '@/modules/messaging/numbers/crm/inbox/jobs/assign-plan';

const NOW = new Date('2026-12-18T08:00:00.000Z');
const person = (id: string, lastAssignedAt: string | null, available = true) => ({
  id,
  available,
  lastAssignedAt,
});
const chat = (conversation_id: string, owner_id: string | null = null) => ({
  conversation_id,
  owner_id,
});
const chats = (...ids: string[]) => ids.map((id) => chat(id));

describe('assignPlan', () => {
  it('gives each chat to the person whose turn is oldest, then moves them to the back', () => {
    const people = [person('b', '2026-12-17T08:00:00.000Z'), person('a', null)];
    expect(assignPlan({ chats: chats('c1', 'c2', 'c3'), people, serverNow: NOW })).toEqual([
      { conversation_id: 'c1', profile_id: 'a' },
      { conversation_id: 'c2', profile_id: 'b' },
      { conversation_id: 'c3', profile_id: 'a' },
    ]);
  });

  it('skips the unavailable; nobody available, nothing planned', () => {
    const people = [person('a', null, false), person('b', '2026-12-17T08:00:00.000Z')];
    expect(
      assignPlan({ chats: chats('c1', 'c2'), people, serverNow: NOW }).map((p) => p.profile_id),
    ).toEqual(['b', 'b']);
    expect(
      assignPlan({ chats: chats('c1'), people: [person('a', null, false)], serverNow: NOW }),
    ).toEqual([]);
  });

  it("gives a lead's chat to its owner, whoever's turn it is, and takes no turn for it", () => {
    const people = [person('a', null), person('b', '2026-12-17T08:00:00.000Z')];
    const queue = [chat('c1', 'owner'), chat('c2'), chat('c3', 'b'), chat('c4')];
    expect(assignPlan({ chats: queue, people, serverNow: NOW })).toEqual([
      { conversation_id: 'c1', profile_id: 'owner' },
      { conversation_id: 'c2', profile_id: 'a' },
      { conversation_id: 'c3', profile_id: 'b' },
      { conversation_id: 'c4', profile_id: 'b' },
    ]);
  });

  it("still gives owners their chats when nobody's turn is open", () => {
    const queue = [chat('c1'), chat('c2', 'owner')];
    expect(assignPlan({ chats: queue, people: [], serverNow: NOW })).toEqual([
      { conversation_id: 'c2', profile_id: 'owner' },
    ]);
  });

  it('keeps the queue order (newest first, as read)', () => {
    const people = [person('a', null)];
    const planned = assignPlan({ chats: chats('new', 'old'), people, serverNow: NOW });
    expect(planned.map((p) => p.conversation_id)).toEqual(['new', 'old']);
  });

  it('never changes the people it was given', () => {
    const people = [person('a', null)];
    assignPlan({ chats: chats('c1'), people, serverNow: NOW });
    expect(people[0]?.lastAssignedAt).toBeNull();
  });
});
