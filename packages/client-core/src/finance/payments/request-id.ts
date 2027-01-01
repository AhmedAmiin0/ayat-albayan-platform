/** The clientRequestId of a form: made on the first send, re-sent on every retry until `settle()`. */
export interface PendingRequestId {
  current: () => string;
  /** After the API recorded it: the next send is a new payment with a new id. */
  settle: () => void;
}

/** One idempotency id per attempt, re-sent until the API answers (rule 8): a lost reply returns the payment already recorded. */
export function pendingRequestId(make: () => string): PendingRequestId {
  let id: string | null = null;
  return {
    current: () => (id ??= make()),
    settle: () => {
      id = null;
    },
  };
}

/**
 * One clientRequestId per key of what a save creates (a student and a pricing), kept while the
 * form lives: a retry of the same save replays it, a switch to a sibling or to another price is a
 * new request, never the package or link made for the first.
 */
export function requestIdFor(make: () => string): (key: string) => string {
  const issued = new Map<string, string>();
  return (key) => {
    const known = issued.get(key) ?? make();
    issued.set(key, known);
    return known;
  };
}

/** The key of a package save: its student and its pricing. */
export const packageKey = (save: { studentId: string; pricing: object }): string =>
  `${save.studentId} ${JSON.stringify(save.pricing)}`;
