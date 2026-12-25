type Send<T> = (input: T) => Promise<void>;

/**
 * A staff action the people's own pages carry out: LiveKit's server tells them, on Agora this page
 * does once the api accepted (docs/82 §4). It fails when either did, so that staff can try again.
 */
export const thenTell = <T>(call: Send<T> | null, tell: Send<T>): Send<T> | null =>
  call &&
  (async (input) => {
    await call(input);
    await tell(input);
  });
