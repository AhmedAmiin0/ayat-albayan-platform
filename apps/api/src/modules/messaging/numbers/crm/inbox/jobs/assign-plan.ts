import { pickByTurn, type TurnCandidate } from '@ab/shared';
import type { CrmClaimPair } from '@/modules/messaging/numbers/crm/inbox/store';

interface PlanInput {
  chats: readonly string[];
  people: readonly TurnCandidate[];
  serverNow: Date;
}

/**
 * Who gets each unassigned chat, oldest first: pickByTurn over the available people, the one just
 * picked moving to the back of the turn (a later time each), so a batch spreads evenly.
 */
export function assignPlan({ chats, people, serverNow }: PlanInput): CrmClaimPair[] {
  const turns = new Map(people.map((p) => [p.id, { ...p }]));
  const pairs: CrmClaimPair[] = [];
  for (const [i, chat] of chats.entries()) {
    const pick = pickByTurn([...turns.values()]);
    if (pick === null) break;
    pairs.push({ conversation_id: chat, profile_id: pick.id });
    pick.lastAssignedAt = new Date(serverNow.getTime() + i + 1).toISOString();
  }
  return pairs;
}
