/** An answer on its way, until the test lets it arrive or loses it. */
export function wire<TAnswer>() {
  let resolve: (answer: TAnswer) => void = () => undefined;
  let reject: (why: Error) => void = () => undefined;
  const promise = new Promise<TAnswer>((arrive, lose) => {
    resolve = arrive;
    reject = lose;
  });
  return { promise, resolve, reject };
}
