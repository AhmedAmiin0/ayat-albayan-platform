import { pickByTurn, type TurnCandidate } from '@ab/shared';
import type { CrmClaimPair, CrmQueueChat } from '@/modules/messaging/numbers/crm/inbox/store';

interface PlanInput {
  chats: readonly CrmQueueChat[];
  people: readonly TurnCandidate[];
  serverNow: Date;
}

/**
 * Who gets each queued chat, in the queue's order (newest first). A lead with an enabled owner
 * goes to that owner and takes nobody's turn; an owner-less one goes by pickByTurn over the
 * available people, the one just picked moving to the back (a later time each), so a batch
 * spreads evenly. With nobody available, owner-less chats wait for the next run.
 */
export function assignPlan({ chats, people, serverNow }: PlanInput): CrmClaimPair[] {
  const turns = new Map(people.map((p) => [p.id, { ...p }]));
  let taken = 0;
  const byTurn = (conversation_id: string): CrmClaimPair[] => {
    const pick = pickByTurn([...turns.values()]);
    if (pick === null) return [];
    taken += 1;
    pick.lastAssignedAt = new Date(serverNow.getTime() + taken).toISOString();
    return [{ conversation_id, profile_id: pick.id }];
  };
  return chats.flatMap((c) =>
    c.owner_id === null
      ? byTurn(c.conversation_id)
      : [{ conversation_id: c.conversation_id, profile_id: c.owner_id }],
  );
}
