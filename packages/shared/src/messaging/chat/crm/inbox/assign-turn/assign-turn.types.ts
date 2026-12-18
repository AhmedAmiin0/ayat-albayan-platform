/** A person auto-assign may give a chat to; `lastAssignedAt` null = never given one. */
export interface TurnCandidate {
  id: string;
  available: boolean;
  lastAssignedAt: string | null;
}
