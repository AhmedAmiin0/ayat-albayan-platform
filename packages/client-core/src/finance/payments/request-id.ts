/**
 * The clientRequestId of a form: made on the first send, re-sent on every retry until `settle()`.
 * `key` names what is paid (a package) in a form that can pay one of several: each has its own id.
 */
export interface PendingRequestId {
  current: (key?: string) => string;
  /** After the API recorded it: the next send is a new payment with a new id. */
  settle: (key?: string) => void;
}

/**
 * One idempotency id per attempt, re-sent until the API answers (rule 8): a lost reply returns the
 * payment already recorded.
 */
export function pendingRequestId(make: () => string): PendingRequestId {
  const issued = new Map<string, string>();
  return {
    current: (key = '') => {
      const id = issued.get(key) ?? make();
      issued.set(key, id);
      return id;
    },
    settle: (key = '') => {
      issued.delete(key);
    },
  };
}

/**
 * One clientRequestId per key of what a save creates (a student and a pricing), kept while the
 * form lives: a retry of the same save replays it, a switch to a sibling or to another price is a
 * new request, never the package or link made for the first.
 */
export function requestIdFor(make: () => string): (key: string) => string {
  return pendingRequestId(make).current;
}

/** The key of a package save: its student and its pricing. */
export const packageKey = (save: { studentId: string; pricing: object }): string =>
  `${save.studentId} ${JSON.stringify(save.pricing)}`;
