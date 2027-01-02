// What a mocked repo answers in the HTTP tests of the staff file (test-only).

export const answer =
  <V>(value: V) =>
  (): Promise<V> =>
    Promise.resolve(value);
export const none = answer([]);
export const nobody = answer(null);
export const nothing = answer(undefined);
