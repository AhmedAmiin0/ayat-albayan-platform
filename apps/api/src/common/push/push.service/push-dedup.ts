/** The push_notifications key of one event for one login: a repeat writes nothing (rule 8). */
export const pushDedupKey = (event: { kind: string; subject: string }, profileId: string): string =>
  `${event.kind}:${event.subject}:${profileId}`;
