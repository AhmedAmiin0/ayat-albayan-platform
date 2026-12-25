const unanswered = new Map<string, { balance: string; id: string }>();

/**
 * The clientRequestId of a money save for `target` (a package, a teacher) as it stands at
 * `balance`. It outlives the dialog: one left before its answer came and opened again sends the
 * same id, so nothing is booked twice. A moved balance makes the next save one of its own.
 */
export function requestIdOf(target: string, balance: string): string {
  const known = unanswered.get(target);
  const id = known?.balance === balance ? known.id : crypto.randomUUID();
  unanswered.set(target, { balance, id });
  return id;
}

/** After a booking the next save needs a new id; `id` keeps a late answer off the next one's. */
export function forgetRequestId(target: string, id = unanswered.get(target)?.id): void {
  if (unanswered.get(target)?.id === id) unanswered.delete(target);
}
